"""Doctor (SC-11): read-only environment report — NO side-effect installs.

Replaces the legacy ``cli/dependency_checker.py`` auto-pip behavior per
R-14: this service only *reports* — it never downloads, never pip-installs,
never touches the network beyond library import probing (which does no
network access; ``importlib.util.find_spec`` is file-system metadata).
"""

from __future__ import annotations

import importlib
import importlib.util
import platform
import sys
from dataclasses import dataclass, field
from typing import Optional, Protocol, Tuple

from vscanner.core.models import ToolId, ToolState, ToolStatusReflected

__all__ = ["PackageStatus", "DependencyReport", "collect_dependency_report",
           "check_tool_status", "is_frozen", "RUNTIME_PACKAGES",
           "ENGINE_REQUIRED_PACKAGES", "SURFACE_ONLY_PACKAGES"]

# The three proven runtime dependencies of the whole repository (grep-verified
# in Stage 00; the six over-declared entries were removed).
RUNTIME_PACKAGES = ("rich", "click", "jinja2")

# What the packaged desktop sidecar actually ships: only the engine plus the
# JSON-RPC bridge. Its third-party runtime closure is jinja2 (report
# templates). rich and click serve the Textual TUI and the legacy CLI, which
# are NOT part of the Electron distribution - reporting them as "missing"
# inside a packaged build would be a false alarm, so a frozen build checks
# the engine set instead and says why.
ENGINE_REQUIRED_PACKAGES = ("jinja2",)
SURFACE_ONLY_PACKAGES = ("rich", "click")

_OWNED_TOOLS = (ToolId.ADB,)


@dataclass(frozen=True, slots=True)
class PackageStatus:
    name: str
    installed: bool


@dataclass(frozen=True, slots=True)
class DependencyReport:
    python_version: str
    packages: Tuple[PackageStatus, ...] = ()
    tools: Tuple[ToolStatusReflected, ...] = ()
    notes: Tuple[str, ...] = field(default_factory=tuple)

    @property
    def all_packages_present(self) -> bool:
        return all(p.installed for p in self.packages)

    def missing_packages(self) -> tuple:
        return tuple(p.name for p in self.packages if not p.installed)


def _package_installed(name: str) -> bool:
    """Import-probe without importing side effects (spec lookup only)."""
    try:
        return importlib.util.find_spec(name) is not None
    except Exception:
        return False  # broken namespace packages: report honestly as absent


def _package_importable(name: str) -> bool:
    """Frozen-build probe: resolve through the real import machinery.

    A Nuitka-compiled package exposes no importlib metadata, so
    ``find_spec`` blind-spots on packages that ARE part of the packaged
    executable (and cannot distinguish them from genuinely absent ones) —
    the observed F-1 mechanism. Importing the module through the frozen
    importer is the direct, honest evidence of presence in the build:
    ModuleNotFoundError means the package is not part of this executable.
    """
    try:
        return importlib.import_module(name) is not None
    except Exception:
        return False


def is_frozen() -> bool:
    """Running as a compiled/packaged executable (Nuitka standalone).

    Nuitka deliberately does *not* set ``sys.frozen``; its documented
    run-time detection is the module-level ``__compiled__`` marker the
    compiler injects into every compiled module (Nuitka README,
    "Detecting Nuitka at run time"). Verified empirically through the
    packaged candidate: source-run ⇒ False, compiled exe ⇒ True.
    """
    return "__compiled__" in globals()


_FROZEN_NOTE = (
    "packaged (frozen) build: runtime packages are compiled into the "
    "executable — source-environment package statuses do not apply"
)


class _ToolStatusService(Protocol):
    """Shape of the provisioning service the doctor reflects statuses from."""

    def tool_status(self, tool: ToolId) -> ToolStatusReflected:
        ...


_RUN_PACKAGES_NOTE = "doctor is report-only: installs happen only by explicit user action"


def check_tool_status(tool, service) -> ToolStatusReflected:
    """Reflect a tool's status through its provisioning service (read-only)."""
    try:
        return service.tool_status(tool)
    except Exception as exc:  # tool probing must never crash the doctor
        return ToolStatusReflected(
            tool=tool, state=ToolState.NOT_FOUND, notes=(f"probe failed: {exc}",)
        )


def collect_dependency_report(
    tools_service: Optional[_ToolStatusService] = None,
    extra_notes: Tuple[str, ...] = (),
) -> DependencyReport:
    """Build the doctor's data report.

    ``tools_service`` is an optional :class:`ToolProvisioningService` — the
    doctor stays constructible even when provisioning was never configured
    (an adb probe then shows the honest NOT_FOUND state).
    """
    frozen = is_frozen()
    package_names = ENGINE_REQUIRED_PACKAGES if frozen else RUNTIME_PACKAGES
    packages = tuple(
        PackageStatus(
            name=name,
            installed=(_package_importable(name) if frozen
                       else _package_installed(name)))
        for name in package_names
    )
    tools: Tuple[ToolStatusReflected, ...] = ()
    if tools_service is not None:
        tools = tuple(check_tool_status(t, tools_service) for t in _OWNED_TOOLS)

    notes = list(extra_notes)
    if frozen:
        notes.append(_FROZEN_NOTE)
        notes.append(
            "rich and click serve the terminal UI and legacy CLI surfaces, "
            "which are not part of the packaged desktop sidecar"
        )
    notes.append("doctor is report-only: installs happen only by explicit user action")
    return DependencyReport(
        python_version=f"{platform.python_implementation()} {sys.version.splitlines()[0].strip()}",
        packages=packages,
        tools=tools,
        notes=tuple(notes),
    )
