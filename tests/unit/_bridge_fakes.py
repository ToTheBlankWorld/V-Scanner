"""Shared fakes for the JSON-RPC bridge tests (no device, no subprocess)."""

from __future__ import annotations

from typing import Optional

from vscanner.core.models import (
    CaseManifest,
    ConnectionInfo,
    DeviceProfile,
    DeviceState,
    OperationResult,
    RootStatus,
    SensorReading,
    SensorStatus,
    ToolId,
    ToolState,
    ToolStatusReflected,
)


class FakeDiscovery:
    def __init__(self, rows: tuple = ()) -> None:
        self.rows = rows

    def list_devices(self, timeout: float = 10.0):
        return self.rows


class FakeDeviceInfo:
    def get_basic_profile(self) -> DeviceProfile:
        return DeviceProfile(serial="S1", model="Fake Phone")

    def get_full_profile(self) -> DeviceProfile:
        return DeviceProfile(serial="S1", model="Fake Phone", sdk_int=35)


class FakeRoot:
    def probe_evidence(self):
        return RootStatus.NOT_ROOTED, ("su unavailable to shell",)

    def probe_evidence_words(self):
        return "not-rooted", ("su unavailable to shell",)


class FakeMonitor:
    def read_sensor_values_once(self):
        return (SensorReading(
            name="Accelerometer", status=SensorStatus.AVAILABLE,
            values=("1.0", "2.0", "3.0"),
        ),)


class FakeAdmin:
    def __init__(self) -> None:
        self.calls: list = []

    def uninstall_app(self, package, confirmation):
        from vscanner.services.admin import validate_confirmation

        validate_confirmation(confirmation, f"uninstall:{package}")
        self.calls.append(package)
        return OperationResult(ok=True, adb_returncode=0, message="Success")


class FakeForensics:
    def __init__(self) -> None:
        self.created: list = []

    def create_case(self, device_serial=None, case_name="", note="",
                    device_model=None, android_version=None):
        self.created.append(case_name)
        return CaseManifest(
            case_id=case_name or "case_default",
            device_serial=device_serial,
            device_model=device_model,
            android=android_version,
            note=note,
        )

    def load_case(self, case_id: str) -> CaseManifest:
        return CaseManifest(case_id=case_id)


class FakeProvisioning:
    def __init__(self) -> None:
        self.provisioned: list = []

    def tool_status(self, tool: ToolId) -> ToolStatusReflected:
        return ToolStatusReflected(tool=tool, state=ToolState.NOT_FOUND)

    def provision_tool(self, tool: ToolId, version=None, progress=None,
                       context=None) -> ToolStatusReflected:
        self.provisioned.append(tool)
        return self.tool_status(tool)


class FakeMirror:
    def stop(self, pid: Optional[int] = None):
        return (1234,) if pid is None else (pid,)


class FakeRegistry:
    """Registry-shaped object: only the faces the bridge tests touch."""

    def __init__(self, client=None) -> None:
        self._client = client
        self.discovery_service = FakeDiscovery((
            ConnectionInfo(serial="S1", state=DeviceState.DEVICE),
        ))
        self.device_info_service = FakeDeviceInfo()
        self.root_service = FakeRoot()
        self.monitor_service = FakeMonitor()
        self.admin_service = FakeAdmin()
        self.forensics_service = FakeForensics()
        self.provisioning_service = FakeProvisioning()
        self.mirror_service = FakeMirror()

    def client(self, serial: Optional[str] = None):
        return self._client

    def discovery(self):
        return self.discovery_service

    def device_info(self, serial: Optional[str] = None):
        return self.device_info_service

    def root_status(self, serial: Optional[str] = None):
        return self.root_service

    def monitor(self, serial: Optional[str] = None):
        return self.monitor_service

    def admin(self, serial: Optional[str] = None):
        return self.admin_service

    def forensics(self, serial: Optional[str] = None, case_root=None):
        return self.forensics_service

    def mirror(self, serial: Optional[str] = None):
        return self.mirror_service

    def provisioning(self):
        return self.provisioning_service

    def demo(self):
        from vscanner.services.demo import DemoService

        return DemoService()
