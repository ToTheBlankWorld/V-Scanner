"""Compile the JSON-RPC engine sidecar with Nuitka (standalone).

Pipeline:
1. preflight  — repository inputs, Python floor, pyproject version read.
2. compile    — Nuitka standalone build of ``vscanner/bridge/__main__.py``
                (the launcher is generated in a temp dir so no build-script
                import can leak into the frozen closure).
3. install    — copy the compiled ``vscanner-bridge.exe`` and its runtime
                directory into ``electron/resources/backend/`` (the
                electron-builder ``extraResources`` source).

The output directory is build-owned and recreated on every run; generated
binaries never enter the Git tree (``electron/resources/backend`` is
gitignored).

CLI::

    py -3.12 -m packaging_backend.build_backend [--out-dir PATH] [--keep-work]
"""

from __future__ import annotations

import argparse
import shutil
import subprocess
import sys
import tempfile
from pathlib import Path

from packaging_backend import BRIDGE_EXECUTABLE_NAME

__all__ = ["BuildError", "build_bridge"]

REPO_ROOT = Path(__file__).resolve().parents[1]
DEFAULT_OUT = REPO_ROOT / "electron" / "resources" / "backend"


class BuildError(RuntimeError):
    """Actionable packaging failure (missing toolchain or artifact)."""


def build_bridge(out_dir: Path = DEFAULT_OUT, *, keep_work: bool = False) -> Path:
    """Compile and install the sidecar; returns the installed executable path."""
    if sys.version_info < (3, 10):
        raise BuildError("Python 3.10+ is required to build the engine sidecar")

    bridge_entry = REPO_ROOT / "vscanner" / "bridge" / "__main__.py"
    if not bridge_entry.is_file():
        raise BuildError(f"bridge entry point is missing: {bridge_entry}")

    out_dir = Path(out_dir).resolve()
    if out_dir.exists():
        shutil.rmtree(out_dir)  # build-owned output, recreated every run
    out_dir.mkdir(parents=True)

    work = Path(tempfile.mkdtemp(prefix="vscanner-backend-"))
    try:
        launcher = work / "vscanner_bridge_launcher.py"
        launcher.write_text(
            "# Generated launcher: delegates to the real bridge entry point.\n"
            "import sys\n"
            "from vscanner.bridge.__main__ import main\n"
            "if __name__ == '__main__':\n"
            "    sys.exit(main())\n",
            encoding="utf-8",
        )
        dist = work / "dist"
        command = [
            sys.executable, "-m", "nuitka",
            "--mode=standalone",
            "--assume-yes-for-downloads",
            "--mingw64",
            "--windows-console-mode=force",
            "--include-package=vscanner",
            "--nofollow-import-to=ui_terminal",
            "--nofollow-import-to=tests",
            "--nofollow-import-to=cli",
            "--nofollow-import-to=android",
            "--nofollow-import-to=packaging_backend",
            f"--output-dir={dist}",
            "--output-folder-name=vscanner-bridge.dist",
            f"--output-filename={BRIDGE_EXECUTABLE_NAME}",
        ]
        icon_path = REPO_ROOT / "electron" / "build" / "icon.ico"
        if icon_path.is_file():
            command.append(f"--windows-icon-from-ico={icon_path}")
        command.append(str(launcher))
        print("[backend] compiling with Nuitka …")
        proc = subprocess.run(command, cwd=str(REPO_ROOT), check=False)
        if proc.returncode != 0:
            raise BuildError(f"Nuitka failed with exit code {proc.returncode}")

        compiled = dist / "vscanner-bridge.dist"
        executable = compiled / BRIDGE_EXECUTABLE_NAME
        if not executable.is_file():
            raise BuildError(f"expected executable missing after compile: {executable}")

        for entry in compiled.iterdir():
            target = out_dir / entry.name
            if entry.is_dir():
                shutil.copytree(entry, target)
            else:
                shutil.copy2(entry, target)
        installed = out_dir / BRIDGE_EXECUTABLE_NAME
        if not installed.is_file():
            raise BuildError(f"install failed; executable not found at {installed}")
        print(f"[backend] installed {installed}")
        return installed
    finally:
        if keep_work:
            print(f"[backend] work directory kept: {work}")
        else:
            shutil.rmtree(work, ignore_errors=True)


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(
        prog="packaging_backend.build_backend",
        description="Compile the V-Scanner JSON-RPC engine sidecar (Nuitka standalone)",
    )
    parser.add_argument("--out-dir", type=Path, default=DEFAULT_OUT)
    parser.add_argument("--keep-work", action="store_true")
    args = parser.parse_args(argv)
    try:
        build_bridge(args.out_dir, keep_work=args.keep_work)
    except BuildError as error:
        print(f"BACKEND BUILD FAILED: {error}", file=sys.stderr)
        return 1
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
