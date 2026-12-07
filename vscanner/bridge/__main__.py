"""Entry point for the Electron sidecar: ``python -m vscanner.bridge``.

Also installed as the ``vscanner-bridge`` console script. stdout is the
protocol channel, so nothing is printed here; startup failures go to stderr
with a typed message and a non-zero exit code.
"""

from __future__ import annotations

import sys

from vscanner.bridge.server import RpcServer
from vscanner.bridge.session import default_session

__all__ = ["main"]


def main() -> int:
    try:
        server = RpcServer(default_session())
    except Exception as exc:  # startup failure: typed, concise, stderr only
        print(
            f"vscanner-bridge could not start ({type(exc).__name__}): {exc}",
            file=sys.stderr,
        )
        return 1
    return server.run()


if __name__ == "__main__":
    raise SystemExit(main())
