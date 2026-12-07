"""Line-delimited JSON-RPC server loop for the Electron sidecar.

Concurrency model:

* the main thread reads stdin line by line (a blocking transport read);
* each request runs on a small thread pool, because engine calls are
  blocking subprocess work (adb, dumpsys, downloads) and must never stall
  the reader;
* a single writer lock serializes stdout, since both request handlers and
  ``JobManager`` worker threads (event notifications) write responses;
* stdout carries protocol frames only — diagnostics go to stderr.

Shutdown is graceful: ``app.shutdown`` (or stdin EOF) stops accepting new
lines, waits for in-flight handlers, and returns.
"""

from __future__ import annotations

import sys
import threading
from concurrent.futures import ThreadPoolExecutor
from typing import IO, Any, Optional

from vscanner.bridge.protocol import (
    METHOD_NOT_FOUND,
    ProtocolError,
    encode_message,
    error_object,
    error_response,
    parse_request,
    success_response,
)
from vscanner.bridge.session import BridgeSession

__all__ = ["RpcServer"]


class RpcServer:
    """JSON-RPC 2.0 over one input/output stream pair."""

    def __init__(
        self,
        session: BridgeSession,
        input_stream: Optional[IO[str]] = None,
        output_stream: Optional[IO[str]] = None,
        max_workers: int = 4,
    ) -> None:
        self._session = session
        self._input = input_stream if input_stream is not None else sys.stdin
        self._output = output_stream if output_stream is not None else sys.stdout
        self._executor = ThreadPoolExecutor(
            max_workers=max_workers, thread_name_prefix="vscanner-rpc")
        self._write_lock = threading.Lock()
        self._shutdown = threading.Event()
        session.set_notifier(self._notify)

    # ------------------------------------------------------------------ #
    # output
    # ------------------------------------------------------------------ #

    def _write(self, payload: dict) -> None:
        line = encode_message(payload)
        with self._write_lock:
            self._output.write(line + "\n")
            self._output.flush()

    def _notify(self, payload: dict) -> None:
        """Notification writer (called from job worker threads)."""
        self._write(payload)

    # ------------------------------------------------------------------ #
    # one frame
    # ------------------------------------------------------------------ #

    def process_line(self, line: str) -> Optional[dict]:
        """Handle one wire line synchronously; returns the response dict
        (``None`` for notifications and blank lines).

        This is the deterministic core the tests drive directly; :meth:`run`
        only adds the thread pool and the read loop around it.
        """
        if not line.strip():
            return None
        try:
            request = parse_request(line)
        except ProtocolError as exc:
            return error_response(None, exc.code, str(exc))

        request_id = request.get("id")
        is_notification = "id" not in request
        method = request["method"]
        params = request.get("params") or {}

        if method == "app.shutdown":
            result: Any = self._session.dispatch(method, params)
            self._shutdown.set()
            return None if is_notification else success_response(request_id, result)

        try:
            result = self._session.dispatch(method, params)
        except KeyError:
            if is_notification:
                return None
            return error_response(
                request_id, METHOD_NOT_FOUND, f"unknown method: {method}")
        except Exception as exc:  # engine error or unexpected failure
            if is_notification:
                return None
            return {"jsonrpc": "2.0", "id": request_id,
                    "error": error_object(exc)}

        if is_notification:
            return None
        return success_response(request_id, result)

    def _process_and_write(self, line: str) -> None:
        response = self.process_line(line)
        if response is not None:
            self._write(response)

    # ------------------------------------------------------------------ #
    # loop
    # ------------------------------------------------------------------ #

    def run(self) -> int:
        """Read until EOF or ``app.shutdown``, then drain in-flight work."""
        try:
            for line in self._input:
                if self._shutdown.is_set():
                    break
                self._executor.submit(self._process_and_write, line)
        except KeyboardInterrupt:  # pragma: no cover - interactive Ctrl+C
            self._shutdown.set()
        finally:
            self._executor.shutdown(wait=True)
        return 0
