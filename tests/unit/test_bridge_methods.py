"""End-to-end bridge flows: scan jobs, job events, admin gating, server frames.

All flows run against fake transports and a fake registry: no device, no
subprocess, no network.
"""

from __future__ import annotations

import io
import json
import time

from _bridge_fakes import FakeRegistry  # type: ignore[import-not-found]
from vscanner.bridge.server import RpcServer
from vscanner.bridge.session import BridgeSession
from vscanner.services.config import ConfigService
from vscanner.services.history import ScanHistoryStore

LISTING = "package:com.example.app\n"

DUMPSYS = """\
Packages:
  Package [com.example.app]:
    versionName=1.2.3
    versionCode=42
    targetSdk=28
    minSdk=21
    requested permissions:
      android.permission.CAMERA
      android.permission.RECORD_AUDIO
"""


class ScanTransport:
    """Fake ADB transport answering the commands a full-device scan runs."""

    def __init__(self) -> None:
        self.calls: list = []

    def run_text(self, cmd, timeout: float = 30.0):
        self.calls.append(list(cmd))
        if list(cmd)[:4] == ["shell", "pm", "list", "packages"]:
            stdout = LISTING
        elif list(cmd)[:3] == ["shell", "dumpsys", "package"]:
            stdout = DUMPSYS
        else:
            stdout = ""
        import subprocess

        return subprocess.CompletedProcess(
            args=list(cmd), returncode=0, stdout=stdout, stderr="")


def _session(tmp_path, transport=None):
    registry = FakeRegistry(client=transport or ScanTransport())
    notifications: list = []
    history = ScanHistoryStore(tmp_path / "history")
    bridge = BridgeSession(
        ConfigService(tmp_path / "config.json"),
        notify=notifications.append,
        registry_factory=lambda path: registry,
        history_store=history,
    )
    bridge.dispatch("config.save", {"adb_path": "C:/fake/adb.exe"})
    return bridge, registry, notifications, history


def _wait_terminal(notifications: list, timeout: float = 10.0) -> dict:
    deadline = time.monotonic() + timeout
    while time.monotonic() < deadline:
        for payload in list(notifications):
            if payload.get("method") != "job.event":
                continue
            params = payload["params"]
            if params["category"] == "terminal":
                return params["event"]
        time.sleep(0.01)
    raise AssertionError("no terminal job event arrived")


def test_full_device_scan_streams_events_and_records_history(tmp_path):
    bridge, _registry, notifications, history = _session(tmp_path)
    started = bridge.dispatch("scan.start", {"serial": "S1"})
    assert started["kind"] == "full_device_scan"

    terminal = _wait_terminal(notifications)
    assert terminal["outcome"] == "succeeded"
    assert terminal["result"]["apps"][0]["app"]["package_name"] == "com.example.app"

    categories = [p["params"]["category"] for p in notifications
                  if p.get("method") == "job.event"]
    assert categories[0] == "started"
    assert "progress" in categories
    assert "finding" in categories
    assert categories[-1] == "terminal"

    last = bridge.dispatch("scan.last", {})
    assert last["status"] == "completed"
    assert last["bundle"] is not None

    recorded = history.recent()
    assert len(recorded) == 1
    assert recorded[0].status == "completed"
    assert recorded[0].total_apps == 1
    assert recorded[0].findings_total >= 2
    assert set(recorded[0].severity_counts_complete()) == {
        "critical", "high", "medium", "low", "info"}


def test_scan_cancel_is_cooperative_and_reported(tmp_path):
    bridge, _registry, notifications, _history = _session(tmp_path)
    bridge.dispatch("scan.start", {"serial": "S1"})
    bridge.dispatch("scan.cancel", {"serial": "S1"})
    terminal = _wait_terminal(notifications)
    assert terminal["outcome"] in ("succeeded", "cancelled")


def test_admin_op_without_confirmation_fails_typed(tmp_path):
    bridge, _registry, notifications, _history = _session(tmp_path)
    bridge.dispatch(
        "admin.op", {"serial": "S1", "op": "uninstall_app",
                     "package": "com.example.app"})
    terminal = _wait_terminal(notifications)
    assert terminal["outcome"] == "failed"
    assert terminal["error"]["kind"] == "ConfirmationRequired"


def test_admin_op_with_fresh_confirmation_runs(tmp_path):
    from datetime import datetime, timezone

    bridge, registry, notifications, _history = _session(tmp_path)
    bridge.dispatch(
        "admin.op", {"serial": "S1", "op": "uninstall_app",
                     "package": "com.example.app",
                     "confirmation": {
                         "reference": "uninstall:com.example.app",
                         "confirmed_at": datetime.now(timezone.utc).isoformat(),
                     }})
    terminal = _wait_terminal(notifications)
    assert terminal["outcome"] == "succeeded"
    assert registry.admin_service.calls == ["com.example.app"]


def test_monitor_sensors_once_returns_honest_rows(tmp_path):
    bridge, _registry, _notifications, _history = _session(tmp_path)
    rows = bridge.dispatch("monitor.sensors_once", {"serial": "S1"})
    assert rows[0]["status"] == "available"
    assert rows[0]["values"] == ["1.0", "2.0", "3.0"]


def test_duplicate_scan_is_refused_by_the_job_mutex(tmp_path):
    import threading

    import pytest

    from vscanner.core.errors import JobConflictError

    gate = threading.Event()

    class BlockingTransport(ScanTransport):
        def run_text(self, cmd, timeout: float = 30.0):
            gate.wait(5)
            return super().run_text(cmd, timeout)

    bridge, _registry, _notifications, _history = _session(
        tmp_path, transport=BlockingTransport())
    try:
        bridge.dispatch("scan.start", {"serial": "S1"})
        with pytest.raises(JobConflictError):
            bridge.dispatch("scan.start", {"serial": "S1"})
    finally:
        gate.set()
        bridge.dispatch("scan.cancel", {"serial": "S1"})
        bridge.dispatch("app.shutdown", {})


# ---------------------------------------------------------------------------
# server framing
# ---------------------------------------------------------------------------


def _server(tmp_path) -> RpcServer:
    bridge, _registry, _notifications, _history = _session(tmp_path)
    return RpcServer(bridge, io.StringIO(""), io.StringIO())


def test_server_answers_requests_and_rejects_unknown_methods(tmp_path):
    server = _server(tmp_path)
    ok = server.process_line(json.dumps(
        {"jsonrpc": "2.0", "id": 1, "method": "ping"}))
    assert ok["id"] == 1 and ok["result"]["pong"] is True

    unknown = server.process_line(json.dumps(
        {"jsonrpc": "2.0", "id": 2, "method": "nope"}))
    assert unknown["error"]["code"] == -32601

    bad_json = server.process_line("{oops")
    assert bad_json["error"]["code"] == -32700


def test_server_maps_engine_errors_to_application_codes(tmp_path):
    server = _server(tmp_path)
    response = server.process_line(json.dumps(
        {"jsonrpc": "2.0", "id": 3, "method": "device.profile",
         "params": {}}))
    assert response["error"]["code"] < -32000
    assert response["error"]["data"]["kind"] == "InputValidationError"


def test_server_notifications_get_no_response(tmp_path):
    server = _server(tmp_path)
    assert server.process_line(json.dumps(
        {"jsonrpc": "2.0", "method": "ping"})) is None
    assert server.process_line("") is None


def test_server_shutdown_stops_the_loop(tmp_path):
    server = _server(tmp_path)
    response = server.process_line(json.dumps(
        {"jsonrpc": "2.0", "id": 9, "method": "app.shutdown"}))
    assert response["result"]["abandoned"] == []
    assert server._shutdown.is_set()


def test_server_run_processes_a_pipe_then_exits(tmp_path):
    bridge, _registry, _notifications, _history = _session(tmp_path)
    stdin = io.StringIO(
        json.dumps({"jsonrpc": "2.0", "id": 1, "method": "ping"}) + "\n")
    stdout = io.StringIO()
    server = RpcServer(bridge, stdin, stdout, max_workers=1)
    assert server.run() == 0
    lines = [line for line in stdout.getvalue().splitlines() if line]
    # ping response, then the shutdown triggered by EOF is not a method:
    assert json.loads(lines[0])["result"]["pong"] is True


def test_single_app_scan_terminal_is_delivered_and_counted(tmp_path):
    """Regression (found on a real emulator): a single-app terminal result is
    an AppScanResult, not a full bundle. Bookkeeping must not raise, the
    terminal notification must always reach the client, and history must
    count the one app that was really analyzed."""
    bridge, _registry, notifications, history = _session(tmp_path)
    bridge.dispatch(
        "scan.start", {"serial": "S1", "package": "com.example.app"})
    terminal = _wait_terminal(notifications)
    assert terminal["outcome"] == "succeeded"
    assert terminal["result"]["app"]["package_name"] == "com.example.app"

    recorded = history.recent()
    assert len(recorded) == 1
    assert recorded[0].kind == "single_app"
    assert recorded[0].total_apps == 1
    assert recorded[0].findings_total >= 1
