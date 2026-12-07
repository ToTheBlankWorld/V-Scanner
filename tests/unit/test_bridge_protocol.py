"""JSON-RPC wire-format tests for vscanner.bridge.protocol."""

from __future__ import annotations

import json

import pytest

from vscanner.bridge.protocol import (
    INTERNAL_ERROR,
    INVALID_REQUEST,
    PARSE_ERROR,
    SERVER_ERROR,
    ProtocolError,
    encode_message,
    error_object,
    error_response,
    parse_request,
    success_response,
)
from vscanner.core.errors import AdbNotAvailable, InputValidationError


def test_parse_valid_request():
    request = parse_request(
        json.dumps({"jsonrpc": "2.0", "id": 7, "method": "ping", "params": {}}))
    assert request["id"] == 7
    assert request["method"] == "ping"


def test_parse_notification_has_no_id():
    request = parse_request(json.dumps(
        {"jsonrpc": "2.0", "method": "job.cancel"}))
    assert "id" not in request


def test_parse_null_params_becomes_empty_object():
    request = parse_request(json.dumps(
        {"jsonrpc": "2.0", "id": 1, "method": "ping", "params": None}))
    assert request["params"] == {}


def test_parse_invalid_json_raises_parse_error():
    with pytest.raises(ProtocolError) as caught:
        parse_request("{not json")
    assert caught.value.code == PARSE_ERROR


def test_parse_non_object_frame_is_invalid_request():
    with pytest.raises(ProtocolError) as caught:
        parse_request("[1, 2, 3]")
    assert caught.value.code == INVALID_REQUEST


def test_parse_missing_method_is_invalid_request():
    with pytest.raises(ProtocolError) as caught:
        parse_request(json.dumps({"jsonrpc": "2.0", "id": 1}))
    assert caught.value.code == INVALID_REQUEST


def test_parse_wrong_version_is_invalid_request():
    with pytest.raises(ProtocolError):
        parse_request(json.dumps({"jsonrpc": "1.0", "id": 1, "method": "ping"}))


def test_encode_message_is_one_ascii_line():
    line = encode_message({"jsonrpc": "2.0", "id": 1, "result": {"name": "café"}})
    assert "\n" not in line
    assert line.isascii()
    assert json.loads(line)["result"]["name"] == "café"


def test_success_and_error_response_shapes():
    assert success_response(3, {"ok": True}) == {
        "jsonrpc": "2.0", "id": 3, "result": {"ok": True}}
    failure = error_response(3, INVALID_REQUEST, "bad", {"field": "x"})
    assert failure["error"]["code"] == INVALID_REQUEST
    assert failure["error"]["data"] == {"field": "x"}


def test_error_object_maps_engine_errors_with_details():
    error = error_object(AdbNotAvailable("no adb", {"path": "C:/nowhere"}))
    assert error["code"] == SERVER_ERROR - 1
    assert error["message"] == "no adb"
    assert error["data"]["path"] == "C:/nowhere"
    assert error["data"]["kind"] == "AdbNotAvailable"


def test_error_object_maps_validation_errors_distinctly():
    assert error_object(InputValidationError("bad")).get("code") != \
        error_object(AdbNotAvailable("no adb")).get("code")


def test_error_object_never_leaks_traceback_for_unexpected_errors():
    error = error_object(RuntimeError("secret device payload"))
    assert error["code"] == INTERNAL_ERROR
    assert "secret device payload" not in error["message"]
    assert "RuntimeError" in error["message"]
