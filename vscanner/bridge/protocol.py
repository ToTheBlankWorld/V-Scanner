"""JSON-RPC 2.0 wire format for the Electron ↔ engine bridge.

Line-delimited JSON: exactly one JSON object per line in each direction.
The implementation is deliberately small and strict:

* a request is an object with a string ``method`` and an optional ``id``
  (``id`` absent → notification, which never receives a response);
* errors use the standard JSON-RPC codes for framing/unknown-method issues
  and the application range (-32000…) for engine failures;
* :func:`error_object` maps the engine's typed :class:`VScannerError`
  taxonomy to a stable ``code``/``message``/``data`` triple, so the renderer
  can branch on the error class without parsing prose.
"""

from __future__ import annotations

import json
from typing import Any, Mapping, Optional

from vscanner.core.errors import (
    AdbCommandError,
    AdbNotAvailable,
    ConfirmationInvalid,
    ConfirmationRequired,
    ConfigError,
    DeepScanUnavailable,
    DeviceNotConnected,
    DeviceUnauthorized,
    ExportError,
    ForensicsError,
    InputValidationError,
    JobConflictError,
    ProvisioningError,
    ToolNotValidated,
    VScannerError,
)

__all__ = [
    "JSONRPC_VERSION",
    "PARSE_ERROR",
    "INVALID_REQUEST",
    "METHOD_NOT_FOUND",
    "INVALID_PARAMS",
    "INTERNAL_ERROR",
    "SERVER_ERROR",
    "parse_request",
    "encode_message",
    "success_response",
    "error_response",
    "error_object",
]

JSONRPC_VERSION = "2.0"

PARSE_ERROR = -32700
INVALID_REQUEST = -32600
METHOD_NOT_FOUND = -32601
INVALID_PARAMS = -32602
INTERNAL_ERROR = -32603
SERVER_ERROR = -32000  # application error range start

# Stable application codes by error class (renderer branches on these).
_ERROR_CODES: Mapping[type, int] = {
    AdbNotAvailable: SERVER_ERROR - 1,
    DeviceNotConnected: SERVER_ERROR - 2,
    DeviceUnauthorized: SERVER_ERROR - 3,
    AdbCommandError: SERVER_ERROR - 4,
    JobConflictError: SERVER_ERROR - 5,
    ConfirmationRequired: SERVER_ERROR - 6,
    ConfirmationInvalid: SERVER_ERROR - 7,
    ConfigError: SERVER_ERROR - 8,
    InputValidationError: SERVER_ERROR - 9,
    ProvisioningError: SERVER_ERROR - 10,
    ToolNotValidated: SERVER_ERROR - 11,
    ExportError: SERVER_ERROR - 12,
    ForensicsError: SERVER_ERROR - 13,
    DeepScanUnavailable: SERVER_ERROR - 14,
}


class ProtocolError(ValueError):
    """A malformed frame (bad JSON, non-object, missing method)."""

    def __init__(self, message: str, code: int = INVALID_REQUEST) -> None:
        super().__init__(message)
        self.code = code


def parse_request(line: str) -> dict:
    """Decode one wire line into a request dict.

    Raises :class:`ProtocolError` with the JSON-RPC code to report:
    ``PARSE_ERROR`` for invalid JSON, ``INVALID_REQUEST`` for a non-object
    frame or a missing/non-string ``method``.
    """
    try:
        payload = json.loads(line)
    except json.JSONDecodeError as exc:
        raise ProtocolError(f"invalid JSON: {exc}", PARSE_ERROR) from exc
    if not isinstance(payload, dict):
        raise ProtocolError("request must be a JSON object")
    if payload.get("jsonrpc") != JSONRPC_VERSION:
        raise ProtocolError("missing or unsupported jsonrpc version")
    method = payload.get("method")
    if not isinstance(method, str) or not method:
        raise ProtocolError("request method must be a non-empty string")
    params = payload.get("params", {})
    if params is None:
        params = {}
    if not isinstance(params, (dict, list)):
        raise ProtocolError("request params must be an object or array")
    payload["params"] = params
    return payload


def encode_message(payload: Mapping[str, Any]) -> str:
    """Serialize one message as a single wire line (no embedded newlines).

    ``ensure_ascii`` keeps the frame byte-safe for transports that are not
    guaranteed UTF-8 clean, and ``separators`` keeps it compact.
    """
    return json.dumps(dict(payload), ensure_ascii=True, separators=(",", ":"))


def success_response(request_id: Any, result: Any) -> dict:
    return {"jsonrpc": JSONRPC_VERSION, "id": request_id, "result": result}


def error_response(request_id: Any, code: int, message: str,
                   data: Optional[Mapping[str, Any]] = None) -> dict:
    error: dict[str, Any] = {"code": code, "message": message}
    if data:
        error["data"] = dict(data)
    return {"jsonrpc": JSONRPC_VERSION, "id": request_id, "error": error}


def error_object(exc: BaseException) -> dict:
    """Map an exception to the JSON-RPC ``error`` object.

    Engine errors keep their class-specific code and carry the structured
    ``details``; anything unexpected is an ``INTERNAL_ERROR`` whose message
    names only the exception type (never a traceback or device output).
    """
    if isinstance(exc, VScannerError):
        code = SERVER_ERROR
        for klass, klass_code in _ERROR_CODES.items():
            if isinstance(exc, klass):
                code = klass_code
                break
        data = dict(exc.details)
        data["kind"] = type(exc).__name__
        return {"code": code, "message": exc.message, "data": data}
    return {
        "code": INTERNAL_ERROR,
        "message": f"unexpected bridge failure ({type(exc).__name__})",
    }
