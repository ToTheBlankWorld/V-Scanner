"""Build-time tooling for the Electron app's Python engine sidecar.

Nothing here ships inside the application distribution: this package compiles
``vscanner.bridge`` into a standalone executable that electron-builder copies
into ``resources/backend/``.

Naming constraint: this directory is ``packaging_backend`` (NOT
``packaging``) so it can never shadow the PyPI ``packaging`` distribution
that pytest and the surrounding tooling import.
"""

from __future__ import annotations

__all__ = ["BRIDGE_EXECUTABLE_NAME"]

BRIDGE_EXECUTABLE_NAME = "vscanner-bridge.exe"
