"""BridgeSession dispatch tests with registry-shaped fakes."""

from __future__ import annotations

import pytest

from _bridge_fakes import FakeRegistry  # type: ignore[import-not-found]
from vscanner.bridge.session import BridgeSession
from vscanner.core.errors import InputValidationError
from vscanner.services.config import ConfigService
from vscanner.services.history import ScanHistoryStore


@pytest.fixture
def session(tmp_path):
    registry = FakeRegistry()
    notifications: list = []
    bridge = BridgeSession(
        ConfigService(tmp_path / "config" / "config.json"),
        notify=notifications.append,
        registry_factory=lambda path: registry,
        history_store=ScanHistoryStore(tmp_path / "history"),
        provisioning_factory=lambda: registry.provisioning_service,
    )
    bridge.dispatch("config.save", {"adb_path": "C:/fake/adb.exe"})
    return bridge, registry, notifications


def test_ping(session):
    bridge, _registry, _notes = session
    assert bridge.dispatch("ping", {})["pong"] is True


def test_config_get_first_run_is_empty(tmp_path):
    bridge = BridgeSession(
        ConfigService(tmp_path / "config.json"),
        registry_factory=lambda path: FakeRegistry(),
    )
    snapshot = bridge.dispatch("config.get", {})
    assert snapshot == {"adb_path": None, "schema_version": 1, "has_path": False}


def test_config_save_then_get_roundtrip(session, tmp_path):
    bridge, _registry, _notes = session
    saved = bridge.dispatch("config.save", {"adb_path": str(tmp_path / "adb.exe")})
    assert saved["has_path"] is True
    assert bridge.dispatch("config.get", {})["adb_path"] == saved["adb_path"]


def test_config_validate_adb_reports_honest_boolean(session, monkeypatch):
    bridge, _registry, _notes = session
    import vscanner.services.adb.executable as executable

    monkeypatch.setattr(executable, "check_adb_valid", lambda path: path.endswith("adb.exe"))
    assert bridge.dispatch(
        "config.validate_adb", {"path": "C:/tools/adb.exe"})["valid"] is True
    assert bridge.dispatch(
        "config.validate_adb", {"path": "C:/tools/not-adb"})["valid"] is False


def test_devices_list_serializes_connection_rows(session):
    bridge, _registry, _notes = session
    rows = bridge.dispatch("devices.list", {})
    assert rows and rows[0]["serial"] == "S1"
    assert rows[0]["state"] == "device"
    assert rows[0]["transport"] == "unknown"


def test_device_profile_and_root_status(session):
    bridge, _registry, _notes = session
    profile = bridge.dispatch("device.profile", {"serial": "S1"})
    assert profile["model"] == "Fake Phone"
    root = bridge.dispatch("device.root_status", {"serial": "S1"})
    assert root["status"] == "not-rooted"
    assert root["evidence"] == ["su unavailable to shell"]


def test_full_profile_adds_root_tri_state(session):
    bridge, _registry, _notes = session
    profile = bridge.dispatch("device.full_profile", {"serial": "S1"})
    assert profile["sdk_int"] == 35
    assert profile["root_status"] == "not_rooted"


def test_serial_is_required_for_device_methods(session):
    bridge, _registry, _notes = session
    with pytest.raises(InputValidationError):
        bridge.dispatch("device.profile", {})


def test_unknown_method_raises_keyerror(session):
    bridge, _registry, _notes = session
    with pytest.raises(KeyError):
        bridge.dispatch("does.not.exist", {})


def test_params_must_be_an_object(session):
    bridge, _registry, _notes = session
    with pytest.raises(InputValidationError):
        bridge.dispatch("ping", [1, 2])


def test_demo_bundle_is_device_free_and_labeled(session):
    bridge, _registry, _notes = session
    bundle = bridge.dispatch("demo.bundle", {})
    assert bundle["summary"]["demo"] is True
    assert len(bundle["apps"]) == 3


def test_doctor_report_is_serializable(session):
    bridge, _registry, _notes = session
    report = bridge.dispatch("doctor.report", {})
    assert "python_version" in report
    assert isinstance(report["packages"], list)


def test_history_recent_starts_empty(session):
    bridge, _registry, _notes = session
    assert bridge.dispatch("history.recent", {}) == []


def test_scan_last_before_any_scan_is_honest_none(session):
    bridge, _registry, _notes = session
    assert bridge.dispatch("scan.last", {}) == {
        "status": None, "serial": None, "bundle": None}


def test_reports_export_without_a_scan_refuses(session):
    bridge, _registry, _notes = session
    with pytest.raises(InputValidationError):
        bridge.dispatch("reports.export", {})


def test_forensics_case_create_and_load(session):
    bridge, registry, _notes = session
    manifest = bridge.dispatch(
        "forensics.case_create",
        {"serial": "S1", "case_name": "case_alpha", "note": "n"})
    assert manifest["case_id"] == "case_alpha"
    loaded = bridge.dispatch("forensics.load_case", {"case_id": "case_alpha"})
    assert loaded["case_id"] == "case_alpha"
    assert registry.forensics_service.created == ["case_alpha"]


def test_tools_status_reports_the_requested_tool(session):
    bridge, _registry, _notes = session
    status = bridge.dispatch("tools.status", {"tool": "scrcpy"})
    assert status["tool"] == "scrcpy"
    assert status["state"] == "not_found"


def test_tools_status_rejects_unknown_tool(session):
    bridge, _registry, _notes = session
    with pytest.raises(InputValidationError):
        bridge.dispatch("tools.status", {"tool": "not-a-tool"})


def test_tools_provision_submits_a_job(session):
    bridge, registry, _notes = session
    job = bridge.dispatch("tools.provision", {"tool": "scrcpy"})
    assert job["kind"] == "tool_provisioning"
    assert bridge.manager().handle_for(job["job_id"]).wait(10).value == "succeeded"
    assert registry.provisioning_service.provisioned


def test_mirror_status_serializes_tool_state(session):
    bridge, _registry, _notes = session
    status = bridge.dispatch("mirror.status", {})
    assert status["tool"] == "scrcpy"
    assert status["state"] == "not_found"


def test_app_shutdown_is_idempotent(session):
    bridge, _registry, _notes = session
    assert bridge.dispatch("app.shutdown", {})["abandoned"] == []
    assert bridge.dispatch("app.shutdown", {})["abandoned"] == []
