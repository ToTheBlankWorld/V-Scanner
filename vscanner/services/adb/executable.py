"""ADB executable validation and path resolution (SC-7 + R-02 single path).

One authoritative implementation of "is this adb executable?" gathers here —
both the new engine (config service) and the legacy ``adb_setup`` adapter
delegate to these functions, eliminating the previously-shadowed duplicates.
"""

from __future__ import annotations

import os
import shutil
import subprocess
from pathlib import Path
from typing import Callable, Optional, Protocol

from vscanner.core.errors import AdbNotAvailable

__all__ = [
    "check_adb_valid",
    "detect_adb_candidates",
    "resolve_adb_path",
    "resolve_adb_launch_path",
    "SYSTEM_ADB_NAME",
]

SYSTEM_ADB_NAME = "adb"
_VALIDATION_TIMEOUT: float = 5.0
_VERSION_ARG = "version"


def resolve_adb_launch_path(adb_path: str) -> str:
    """Resolve a possibly directory-shaped saved path to the launch target.

    The host convention every user encounters (and that ``provisioning``
    encodes: ``tools_dir / "platform-tools" / adb.exe``) is a *directory*
    containing the adb executable. Windows refuses to CreateProcess a
    directory — it raises ``PermissionError``/``WinError 5`` "Access is
    denied", which is exactly the observed F-2 packaged-app discovery
    failure. One authoritative resolution here (itself executed by
    ``check_adb_valid`` and every client spawn, both validated below):
    a directory resolves to its platform adb executable name; anything
    that is not a directory passes through unchanged so existing missing/
    non-executable paths keep their honest downstream failures.
    """
    candidate = Path(adb_path)
    if candidate.is_dir():
        return str(candidate / ("adb.exe" if os.name == "nt" else "adb"))
    return adb_path


class _Saver(Protocol):
    def __call__(self, adb_path: str) -> None:
        ...


class _Checker(Protocol):
    def __call__(self) -> str:
        """Legacy facade callable returning the installed-on-disk adb path (str if it exists)."""
        ...


def check_adb_valid(adb_path: str) -> bool:
    """Verify the given path points at a launchable ADB executable.

    Mirrors the legacy ``adb -version`` probe exactly (5 s timeout, list
    arguments, zero return code) — the legacy adapter delegates here so there
    is only one implementation to audit for R-02.
    """
    if not adb_path:
        return False
    launch_target = resolve_adb_launch_path(adb_path)
    if not Path(launch_target).exists():
        return False
    try:
        result = subprocess.run(
            [launch_target, _VERSION_ARG],
            capture_output=True,
            timeout=_VALIDATION_TIMEOUT,
            check=False,
        )
    except Exception:
        # typed-honest probe failure: launch-side errors mean "not valid adb"
        return False
    return result.returncode == 0


def check_system_adb() -> bool:
    """Is plain ``adb`` on PATH? (launch probe, not shutil discovery)."""
    resolved = shutil.which(SYSTEM_ADB_NAME)
    if not resolved:
        return False
    return check_adb_valid(SYSTEM_ADB_NAME)


def detect_adb_candidates() -> list[dict]:
    """Discover plausible ADB locations without touching config (SC-7
    auto-detect for the Settings "Detect" affordance): Android SDK env
    vars, the default per-user SDK install, the provisioned tools dir
    (platform-tools and the scrcpy bundle), then PATH. Each existing
    candidate is probe-validated; duplicates collapse by resolved path.
    Returns ``[{path, source, valid}]`` best-first (valid ones first
    within each source priority). Purely observational — saves nothing."""
    exe_name = "adb.exe" if os.name == "nt" else "adb"
    raw: list[tuple[Path, str]] = []

    for env_name in ("ANDROID_HOME", "ANDROID_SDK_ROOT"):
        env_value = os.environ.get(env_name)
        if env_value:
            raw.append((Path(env_value) / "platform-tools" / exe_name, env_name))

    home = Path.home()
    sdk_defaults = (
        [home / "AppData" / "Local" / "Android" / "Sdk"] if os.name == "nt"
        else [home / "Android" / "Sdk", home / "Library" / "Android" / "sdk"]
    )
    raw += [(base / "platform-tools" / exe_name, "default SDK location") for base in sdk_defaults]

    try:
        from vscanner.core.paths import tools_dir

        raw.append((tools_dir() / "platform-tools" / exe_name, "provisioned tools"))
        raw.append((tools_dir() / "scrcpy" / exe_name, "scrcpy bundle"))
    except Exception:
        pass

    which = shutil.which(SYSTEM_ADB_NAME)
    if which:
        raw.append((Path(which), "PATH"))

    seen: set[str] = set()
    candidates: list[dict] = []
    for path, source in raw:
        key = str(path).lower()
        if key in seen or not path.is_file():
            continue
        seen.add(key)
        candidates.append({
            "path": str(path),
            "source": source,
            "valid": check_adb_valid(str(path)),
        })
    candidates.sort(key=lambda c: (not c["valid"],))
    return candidates


def resolve_adb_path(
    validated_saved_path: Optional[str],
    installed_tool_path: Optional[str],
    save: Optional[_Saver] = None,
) -> Optional[str]:
    """Resolve the fallback chain used everywhere ADB is located:

    1. validated saved config path (already validated by the config loader),
    2. the browser-deployed tools-dir adb (validation applies here too),
    3. system adb on PATH.

    ``save`` records the resolution so the next start uses it (legacy
    behavior preserved; new engine writes through the config service).
    Raises ``AdbNotAvailable`` on total failure — silent ``None`` downgrades
    are banned by the data error contract; callers translate if needed.
    """
    if validated_saved_path:
        return validated_saved_path

    if installed_tool_path and check_adb_valid(installed_tool_path):
        if save is not None:
            save(installed_tool_path)
        return installed_tool_path

    if check_system_adb():
        if save is not None:
            save(SYSTEM_ADB_NAME)
        return SYSTEM_ADB_NAME

    raise AdbNotAvailable("ADB binary not found in config, tools dir, or system PATH")
