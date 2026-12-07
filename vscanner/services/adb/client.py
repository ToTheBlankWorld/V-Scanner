"""Subprocess adapter for ADB (SC-7 client half, R-07 binary groundwork).

Policy (R-10):
* Every invocation is an argument LIST; ``shell=True`` never appears here.
* Timeouts are mandatory parameters with sane defaults; a timeout raises
  :class:`AdbCommandError` with ``timeout=True`` so UIs can distinguish a
  hung command from a fast failure.
* Non-zero return codes are carried in :class:`AdbResult` for ``run_text`` —
  callers decide what a failure means (device shells legitimately return
  non-zero). ``run_bytes`` (exec-out) is stricter: byte-safety is only
  meaningful when the process succeeded, so non-zero raises.
* ``FileNotFoundError`` — and any other process-creation ``OSError`` (e.g.
  the OS refusing to launch a directory-shaped or blocked path) — surfaces
  as :class:`AdbNotAvailable`, never as ``None`` results (silent
  downgrades are banned by the error taxonomy); a directory-shaped saved
  adb path resolves to its adb executable first (F-2 fix).

Test ergonomics: services accept any object implementing
``AdbClientProtocol``; unit tests inject fakes and never touch a real adb.
"""

from __future__ import annotations

import subprocess
from dataclasses import dataclass
from typing import Optional, Protocol, Sequence

from vscanner.core.errors import AdbCommandError, AdbNotAvailable
from vscanner.services.adb.executable import resolve_adb_launch_path

__all__ = [
    "AdbResult",
    "AdbClientProtocol",
    "SubprocessAdbClient",
    "DEFAULT_TIMEOUT",
    "build_adb_command",
]

DEFAULT_TIMEOUT: float = 30.0


@dataclass(frozen=True, slots=True)
class AdbResult:
    stdout: str
    stderr: str
    returncode: int


class AdbClientProtocol(Protocol):
    """Structural interface for ADB execution (injectable/mockable)."""

    def run_text(self, cmd: Sequence[str], timeout: float = DEFAULT_TIMEOUT) -> AdbResult:
        """Run a device/host ADB command, returning text output."""
        ...

    def run_bytes(self, cmd: Sequence[str], timeout: float = DEFAULT_TIMEOUT) -> bytes:
        """Byte-safe execution (``adb exec-out`` shape; no text decoding)."""
        ...


def _capture(argv: list, timeout: float, *, text: bool):
    """Run ``argv`` with a HARD timeout and never block on inherited pipes.

    ``subprocess.run(timeout=...)`` kills the direct child on timeout and
    then waits for its pipes to close. An adb client's device-side/adb-server
    descendants can inherit those handles, so that wait can outlive the kill
    by minutes or forever (observed on an emulator during a large APK fetch).
    Here the second wait is bounded too: after it expires the pipe handles are
    closed and the call raises the typed timeout error regardless.
    """
    popen_kwargs: dict = {
        "stdout": subprocess.PIPE,
        "stderr": subprocess.PIPE,
    }
    if text:
        popen_kwargs.update(text=True, encoding="utf-8", errors="replace")
    try:
        process = subprocess.Popen(argv, **popen_kwargs)
    except FileNotFoundError as exc:
        raise AdbNotAvailable(
            f"ADB executable not found or not launchable: {argv[0]}") from exc
    except OSError as exc:
        # The OS refused process creation outright (e.g. WinError 5 on a
        # directory-shaped or blocked executable) - typed, never a raw
        # PermissionError reaching UI banners (F-2 finding).
        raise AdbNotAvailable(
            f"ADB executable launch refused by the operating system: "
            f"{argv[0]} ({exc})") from exc
    command_text = " ".join(str(part) for part in argv[1:])
    try:
        stdout, stderr = process.communicate(timeout=timeout)
    except subprocess.TimeoutExpired as exc:
        process.kill()
        try:
            process.communicate(timeout=5)
        except subprocess.TimeoutExpired:
            # The descendant-held pipe outlived the kill: abandon it instead
            # of hanging the worker (the device-side read is already dead
            # from our side).
            for stream in (process.stdout, process.stderr):
                try:
                    if stream is not None:
                        stream.close()
                except OSError:
                    pass
            try:
                process.wait(timeout=5)
            except subprocess.TimeoutExpired:
                pass
        raise AdbCommandError(
            f"ADB command timed out after {timeout}s: {command_text}",
            cmd=tuple(argv[1:]),
            timeout=True,
        ) from exc
    return process.returncode, stdout, stderr


class SubprocessAdbClient(AdbClientProtocol):
    """Argument-list ADB subprocess adapter (the production transport)."""

    def __init__(self, adb_path: str, serial: Optional[str] = None) -> None:
        self.adb_path = resolve_adb_launch_path(str(adb_path))
        self.serial = serial

    def _full(self, cmd: Sequence[str]) -> list:
        argv = [self.adb_path]
        if self.serial:
            argv.extend(["-s", self.serial])
        argv.extend(str(part) for part in cmd)
        return argv

    def run_text(self, cmd: Sequence[str], timeout: float = DEFAULT_TIMEOUT) -> AdbResult:
        argv = self._full(cmd)
        returncode, stdout, stderr = _capture(argv, timeout, text=True)
        return AdbResult(
            stdout=stdout or "",
            stderr=stderr or "",
            returncode=returncode,
        )

    def run_bytes(self, cmd: Sequence[str], timeout: float = DEFAULT_TIMEOUT) -> bytes:
        # Byte-safe mode: stdout captured raw (no decoding → no byte loss).
        argv = self._full(cmd)
        returncode, stdout, stderr = _capture(argv, timeout, text=False)
        if returncode != 0:
            raise AdbCommandError(
                f"exec-out command failed (rc={returncode})",
                cmd=tuple(argv[1:]),
                returncode=returncode,
                stderr_excerpt=(stderr or b"").decode("utf-8", errors="replace"),
            )
        return stdout or b""


def build_adb_command(adb_path: str, cmd: Sequence[str], serial: Optional[str] = None) -> list:
    """Utility for call-sites and tests that need the exact argv list."""
    argv = [resolve_adb_launch_path(str(adb_path))]
    if serial:
        argv.extend(["-s", str(serial)])
    argv.extend(str(part) for part in cmd)
    return argv
