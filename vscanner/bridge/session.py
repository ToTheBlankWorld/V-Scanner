"""Engine session behind the JSON-RPC bridge.

Owns one :class:`~vscanner.services.registry.ServiceRegistry`,
:class:`~vscanner.services.jobs.JobManager` and
:class:`~vscanner.services.config.ConfigService` for the lifetime of the
Electron app, and exposes every capability the retired Qt desktop surface had
as a JSON-serializable method:

* device discovery / profiles / verified root tri-state;
* package listing, scans, report export and scan history (as jobs);
* monitoring, administration (service-side confirmation gate), forensics,
  mirroring, demo and Doctor.

All values crossing the boundary are plain JSON types built from the typed
engine models (:func:`~vscanner.core.models.model_to_dict`). Job events are
forwarded as ``job.event`` notifications through the ``notify`` callback the
server supplies.
"""

from __future__ import annotations

from datetime import datetime, timezone
from pathlib import Path
from typing import Any, Callable, Mapping, Optional, Protocol, Tuple

from vscanner.core.errors import InputValidationError
from vscanner.core.events import (
    JobEvent,
    JobFindingEvent,
    JobKind,
    JobLogChunkEvent,
    JobProgressEvent,
    JobSnapshotStreamEvent,
    JobStartedEvent,
    JobState,
    JobTerminalEvent,
    OperationConfirmation,
    event_category,
)
from vscanner.core.models import (
    ToolId,
    model_to_dict,
)
from vscanner.core.paths import config_dir, history_dir
from vscanner.services.config import ConfigService
from vscanner.services.doctor import collect_dependency_report
from vscanner.services.history import HistoryEntry, ScanHistoryStore
from vscanner.services.jobs import JobHandle, JobManager
from vscanner.services.orchestration import (
    admin_op_plan,
    app_listing_rows_plan,
    demo_scan_plan,
    export_reports_plan,
    forensics_job_plan,
    full_device_scan_plan,
    monitoring_session_plan,
    single_app_scan_plan,
)
from vscanner.services.registry import ServiceRegistry
from vscanner.services.reports.service import ReportService
from vscanner.services.scanning.app_inventory import PackageInventoryService
from vscanner.services.scanning.scanner import ScanService

__all__ = ["BridgeSession", "Notifier", "default_session"]

Notifier = Callable[[dict], None]


class _RegistryLike(Protocol):
    """The slice of ServiceRegistry the session relies on (tests inject a
    fake with the same shape)."""

    def discovery(self) -> Any: ...
    def client(self, serial: Optional[str] = None) -> Any: ...
    def device_info(self, serial: Optional[str] = None) -> Any: ...
    def root_status(self, serial: Optional[str] = None) -> Any: ...
    def monitor(self, serial: Optional[str] = None) -> Any: ...
    def admin(self, serial: Optional[str] = None) -> Any: ...
    def forensics(self, serial: Optional[str] = None, case_root: Any = None) -> Any: ...
    def mirror(self, serial: Optional[str] = None) -> Any: ...
    def provisioning(self) -> Any: ...
    def demo(self) -> Any: ...


def _utcnow_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


class BridgeSession:
    """One engine session serving one Electron window."""

    def __init__(
        self,
        config_service: ConfigService,
        notify: Optional[Notifier] = None,
        registry_factory: Optional[Callable[[str], Any]] = None,
        history_store: Optional[ScanHistoryStore] = None,
        job_manager: Optional[JobManager] = None,
        provisioning_factory: Optional[Callable[[], Any]] = None,
    ) -> None:
        self._config = config_service
        self._provisioning_factory = provisioning_factory
        self._notify: Notifier = notify or (lambda payload: None)
        self._registry_factory = registry_factory or (lambda path: ServiceRegistry(path))
        self._registry_obj: Optional[Any] = None
        self._registry_adb_path: Optional[str] = None
        self._history = history_store
        self._manager_obj = job_manager
        self._scan_memory: Optional[Tuple[str, Optional[str], Any]] = None
        self._mirror_clients: dict[str, Any] = {}
        self._job_serials: dict[str, str] = {}
        self._methods: dict[str, Callable[[dict], Any]] = {
            "ping": self._ping,
            "config.get": self._config_get,
            "config.save": self._config_save,
            "config.validate_adb": self._config_validate_adb,
            "config.detect_adb": self._config_detect_adb,
            "devices.list": self._devices_list,
            "device.profile": self._device_profile,
            "device.full_profile": self._device_full_profile,
            "device.root_status": self._device_root_status,
            "apps.list.start": self._apps_list_start,
            "apps.list.cancel": self._apps_list_cancel,
            "apps.list.active": self._apps_list_active,
            "scan.start": self._scan_start,
            "scan.cancel": self._scan_cancel,
            "scan.active": self._scan_active,
            "scan.last": self._scan_last,
            "reports.export": self._reports_export,
            "history.recent": self._history_recent,
            "monitor.sensors_once": self._monitor_sensors_once,
            "monitor.hardware_once": self._monitor_hardware_once,
            "monitor.start": self._monitor_start,
            "monitor.stop": self._monitor_stop,
            "monitor.active": self._monitor_active,
            "admin.op": self._admin_op,
            "forensics.case_create": self._forensics_case_create,
            "forensics.load_case": self._forensics_load_case,
            "forensics.op": self._forensics_op,
            "tools.status": self._tools_status,
            "tools.provision": self._tools_provision,
            "mirror.status": self._mirror_status,
            "mirror.launch": self._mirror_launch,
            "mirror.list": self._mirror_list,
            "mirror.stop": self._mirror_stop,
            "demo.bundle": self._demo_bundle,
            "doctor.report": self._doctor_report,
            "jobs.active": self._jobs_active,
            "app.shutdown": self._app_shutdown,
        }

    # ------------------------------------------------------------------ #
    # dispatch
    # ------------------------------------------------------------------ #

    def method_names(self) -> tuple:
        return tuple(sorted(self._methods))

    def dispatch(self, method: str, params: Optional[Mapping[str, Any]]) -> Any:
        """Run one method; unknown names raise a KeyError the server maps
        to METHOD_NOT_FOUND, params must be an object."""
        handler = self._methods.get(method)
        if handler is None:
            raise KeyError(method)
        if params is None:
            params = {}
        if not isinstance(params, Mapping):
            raise InputValidationError(
                "method params must be an object", {"field": "params"})
        return handler(dict(params))

    def notify(self, payload: dict) -> None:
        self._notify(payload)

    def set_notifier(self, notify: Notifier) -> None:
        """Install the transport writer used for event notifications."""
        self._notify = notify

    # ------------------------------------------------------------------ #
    # engine access
    # ------------------------------------------------------------------ #

    def _registry(self) -> _RegistryLike:
        snapshot = self._config.load()
        path = snapshot.adb_path
        if not path:
            from vscanner.core.errors import AdbNotAvailable

            raise AdbNotAvailable(
                "no ADB path saved (first run) — set the ADB executable path "
                "in Settings, then retry"
            )
        if self._registry_obj is None or self._registry_adb_path != path:
            self._registry_obj = self._registry_factory(path)
            self._registry_adb_path = path
        return self._registry_obj

    def manager(self) -> JobManager:
        if self._manager_obj is None:
            self._manager_obj = JobManager(max_workers=2)
            self._manager_obj.subscribe(self._on_job_event)
        return self._manager_obj

    def _on_job_event(self, event: JobEvent) -> None:
        """Worker-thread callback: remember scan outcomes, write history,
        then forward the typed event as a notification.

        Bookkeeping is best-effort and contained: a failure in memory/history
        upkeep must never swallow the terminal notification (the Electron
        client would wait forever for an event that was already produced).
        """
        if isinstance(event, JobStartedEvent) and event.device_serial:
            self._job_serials[event.job_id] = event.device_serial
        if isinstance(event, JobTerminalEvent):
            try:
                self._remember_terminal(event)
            except Exception:
                pass  # the notification below is the authoritative delivery
        self.notify({
            "jsonrpc": "2.0",
            "method": "job.event",
            "params": {
                "category": event_category(event),
                "event": _event_payload(event),
            },
        })

    def _remember_terminal(self, event: JobTerminalEvent) -> None:
        if event.kind not in (JobKind.FULL_DEVICE_SCAN, JobKind.SINGLE_APP_SCAN):
            return
        from vscanner.core.models import ScanResultBundle

        # Only a full-device scan produces an exportable bundle; a single-app
        # scan returns one AppScanResult (its findings already streamed).
        bundle = (
            event.result
            if event.outcome is JobState.SUCCEEDED
            and isinstance(event.result, ScanResultBundle)
            else None
        )
        status = {
            JobState.SUCCEEDED: "completed",
            JobState.CANCELLED: "cancelled",
            JobState.FAILED: "failed",
        }[event.outcome]
        serial = self._job_serials.pop(event.job_id, None)
        if bundle is not None:
            serial = bundle.summary.run.request.config.device_serial or serial
        self._scan_memory = (status, serial, bundle)
        self._record_history(event, bundle, status, serial)

    def _record_history(self, event: JobTerminalEvent, bundle: Any,
                        status: str, serial: Optional[str]) -> None:
        """Append a counters-only history record; never breaks delivery."""
        try:
            store = self._history
            if store is None:
                store = ScanHistoryStore(history_dir())
                self._history = store
            severity = {"critical": 0, "high": 0, "medium": 0,
                        "low": 0, "info": 0}
            total_apps = 0
            findings_total = 0
            scan_id = event.job_id
            kind = ("full_device" if event.kind is JobKind.FULL_DEVICE_SCAN
                    else "single_app")
            if bundle is not None:
                scan_id = bundle.summary.run.request.id
                total_apps = bundle.summary.total_apps
                findings_total = bundle.summary.findings_total
                for app in bundle.apps:
                    for finding in app.findings:
                        key = finding.severity.value.lower()
                        severity[key] = severity.get(key, 0) + 1
            elif (event.outcome is JobState.SUCCEEDED
                  and kind == "single_app"
                  and hasattr(event.result, "findings")):
                # one app really was analyzed: count what it produced
                total_apps = 1
                findings = event.result.findings
                findings_total = len(findings)
                for finding in findings:
                    key = finding.severity.value.lower()
                    severity[key] = severity.get(key, 0) + 1
            store.append(HistoryEntry(
                scan_id=scan_id,
                kind=kind,
                status=status,
                device_serial=serial,
                finished_at_utc=_utcnow_iso(),
                total_apps=total_apps,
                findings_total=findings_total,
                severity_counts=severity,
            ))
        except Exception:
            pass  # history is best-effort; the job outcome is authoritative

    # ------------------------------------------------------------------ #
    # methods: basics
    # ------------------------------------------------------------------ #

    def _ping(self, params: dict) -> dict:
        return {"pong": True, "time": _utcnow_iso()}

    def _config_get(self, params: dict) -> dict:
        snapshot = self._config.load()
        return {
            "adb_path": snapshot.adb_path,
            "schema_version": snapshot.schema_version,
            "has_path": snapshot.has_path,
        }

    def _config_save(self, params: dict) -> dict:
        raw = params.get("adb_path")
        path = None if raw is None else str(raw).strip() or None
        snapshot = self._config.save(path)
        return {"adb_path": snapshot.adb_path,
                "schema_version": snapshot.schema_version,
                "has_path": snapshot.has_path}

    def _config_validate_adb(self, params: dict) -> dict:
        from vscanner.services.adb.executable import check_adb_valid

        raw = params.get("path")
        if not isinstance(raw, str) or not raw.strip():
            raise InputValidationError(
                "path must be a non-empty string", {"field": "path"})
        return {"path": raw.strip(), "valid": check_adb_valid(raw.strip())}

    def _config_detect_adb(self, params: dict) -> dict:
        from vscanner.services.adb.executable import detect_adb_candidates

        return {"candidates": detect_adb_candidates()}

    # ------------------------------------------------------------------ #
    # methods: devices & profiles
    # ------------------------------------------------------------------ #

    def _devices_list(self, params: dict) -> list:
        rows = self._registry().discovery().list_devices()
        return [model_to_dict(row) for row in rows]

    def _device_profile(self, params: dict) -> dict:
        serial = _require_serial(params)
        return model_to_dict(self._registry().device_info(serial).get_basic_profile())

    def _device_full_profile(self, params: dict) -> dict:
        serial = _require_serial(params)
        registry = self._registry()
        profile = registry.device_info(serial).get_full_profile()
        status, evidence = registry.root_status(serial).probe_evidence()
        payload = model_to_dict(profile)
        payload["root_status"] = status.value
        payload["root_evidence"] = list(evidence)
        return payload

    def _device_root_status(self, params: dict) -> dict:
        serial = _require_serial(params)
        word, evidence = self._registry().root_status(serial).probe_evidence_words()
        return {"status": word, "evidence": list(evidence)}

    # ------------------------------------------------------------------ #
    # methods: listing jobs
    # ------------------------------------------------------------------ #

    def _apps_list_start(self, params: dict) -> dict:
        serial = _require_serial(params)
        include_system = bool(params.get("include_system", False))
        plan = app_listing_rows_plan(
            PackageInventoryService(self._registry().client(serial)),
            include_system=include_system,
        )
        handle = self.manager().submit(
            JobKind.APP_LISTING, device_serial=serial, plan=plan,
            params_summary={"device": serial,
                            "scope": "system+third-party" if include_system
                            else "third-party"},
        )
        return _job_payload(handle)

    def _apps_list_cancel(self, params: dict) -> dict:
        serial = _require_serial(params)
        self.manager().cancel_device_work(serial)
        return {"cancelled": True}

    def _apps_list_active(self, params: dict) -> dict:
        serial = _require_serial(params)
        for handle in reversed(self.manager().active_for_device(serial)):
            if handle.kind is JobKind.APP_LISTING:
                return _job_payload(handle)
        return {"job_id": None}

    # ------------------------------------------------------------------ #
    # methods: scanning
    # ------------------------------------------------------------------ #

    def _scan_start(self, params: dict) -> dict:
        serial = _require_serial(params)
        include_system = bool(params.get("include_system", False))
        deep = bool(params.get("deep", False))
        package = params.get("package")
        scan_service = ScanService(self._registry().client(serial))
        if package is None:
            from vscanner.core.models import ScanConfiguration, ScanKind, ScanRequest

            request = ScanRequest(
                kind=ScanKind.FULL_DEVICE,
                config=ScanConfiguration(
                    include_system=include_system, deep=deep,
                    device_serial=serial),
            )
            plan = full_device_scan_plan(scan_service, request)
            kind = JobKind.FULL_DEVICE_SCAN
            summary = {"device": serial, "scope": "full-device"}
        else:
            from vscanner.core.models import ScanConfiguration

            plan = single_app_scan_plan(
                scan_service, str(package),
                config=ScanConfiguration(
                    include_system=include_system, deep=deep,
                    device_serial=serial),
            )
            kind = JobKind.SINGLE_APP_SCAN
            summary = {"device": serial, "package": str(package)}
        if deep:
            summary["depth"] = "deep"
        handle = self.manager().submit(
            kind, device_serial=serial, plan=plan, params_summary=summary)
        return _job_payload(handle)

    def _scan_cancel(self, params: dict) -> dict:
        serial = _require_serial(params)
        cancelled = 0
        for handle in self.manager().active_for_device(serial):
            if handle.kind in (JobKind.FULL_DEVICE_SCAN,
                               JobKind.SINGLE_APP_SCAN):
                handle.cancel()
                cancelled += 1
        return {"cancelled": cancelled}

    def _scan_active(self, params: dict) -> dict:
        serial = _require_serial(params)
        for handle in reversed(self.manager().active_for_device(serial)):
            if handle.kind in (JobKind.FULL_DEVICE_SCAN,
                               JobKind.SINGLE_APP_SCAN):
                return _job_payload(handle)
        return {"job_id": None}

    def _scan_last(self, params: dict) -> dict:
        if self._scan_memory is None:
            return {"status": None, "serial": None, "bundle": None}
        status, serial, bundle = self._scan_memory
        return {"status": status, "serial": serial,
                "bundle": model_to_dict(bundle) if bundle is not None else None}

    # ------------------------------------------------------------------ #
    # methods: reports & history
    # ------------------------------------------------------------------ #

    def _reports_export(self, params: dict) -> dict:
        bundle = self._scan_memory[2] if self._scan_memory else None
        if bundle is None:
            raise InputValidationError(
                "no completed scan is available to export in this session",
                {"field": "bundle"})
        output_dir = params.get("output_dir") or "reports"
        requested = None
        raw_requested = params.get("requested")
        if isinstance(raw_requested, Mapping):
            from vscanner.core.models import ReportFormat

            requested = {
                ReportFormat[key]: value
                for key, value in raw_requested.items()
                if key in ReportFormat.__members__
            }
        report_service = ReportService(output_dir=str(output_dir))
        device_info = params.get("device_info")
        serial = params.get("serial")
        handle = self.manager().submit(
            JobKind.EXPORT,
            device_serial=serial if isinstance(serial, str) else None,
            plan=export_reports_plan(
                report_service, bundle, requested=requested,
                output_dir=str(output_dir),
                device_info=dict(device_info) if isinstance(device_info, Mapping)
                else None,
            ),
            params_summary={"target": "finished scan bundle"},
        )
        return _job_payload(handle)

    def _history_recent(self, params: dict) -> list:
        store = self._history
        if store is None:
            store = ScanHistoryStore(history_dir())
            self._history = store
        return [model_to_dict(entry) for entry in store.recent()]

    # ------------------------------------------------------------------ #
    # methods: monitoring
    # ------------------------------------------------------------------ #

    def _monitor_sensors_once(self, params: dict) -> list:
        serial = _require_serial(params)
        rows = self._registry().monitor(serial).read_sensor_values_once()
        return [model_to_dict(row) for row in rows]

    def _monitor_hardware_once(self, params: dict) -> dict:
        serial = _require_serial(params)
        snapshot = self._registry().monitor(serial).read_hardware_usage_once(
            serial=serial)
        return model_to_dict(snapshot)

    def _monitor_start(self, params: dict) -> dict:
        serial = _require_serial(params)
        interval_s = float(params.get("interval_s", 2.0))
        plan = monitoring_session_plan(
            self._registry().monitor(serial), serial, interval_s=interval_s)
        handle = self.manager().submit(
            JobKind.MONITORING_SESSION, device_serial=serial, plan=plan,
            params_summary={"device": serial,
                            "interval_s": f"{interval_s:g}"},
        )
        return _job_payload(handle)

    def _monitor_stop(self, params: dict) -> dict:
        serial = _require_serial(params)
        for handle in reversed(self.manager().active_for_device(serial)):
            if handle.kind is JobKind.MONITORING_SESSION:
                handle.cancel()
                return {"cancelled": True, "job_id": handle.id}
        return {"cancelled": False, "job_id": None}

    def _monitor_active(self, params: dict) -> dict:
        serial = _require_serial(params)
        for handle in reversed(self.manager().active_for_device(serial)):
            if handle.kind is JobKind.MONITORING_SESSION:
                return _job_payload(handle)
        return {"job_id": None}

    # ------------------------------------------------------------------ #
    # methods: administration (service-side confirmation gate)
    # ------------------------------------------------------------------ #

    def _admin_op(self, params: dict) -> dict:
        serial = _require_serial(params)
        op = str(params.get("op", ""))
        if op not in ("launch_app", "force_stop_app", "uninstall_app"):
            raise InputValidationError(
                f"unsupported administration operation {op!r}",
                {"field": "op"})
        package = str(params.get("package", "")).strip()
        if not package:
            raise InputValidationError(
                "package must be a non-empty string", {"field": "package"})
        confirmation = _parse_confirmation(params.get("confirmation"))
        plan = admin_op_plan(
            self._registry().admin(serial), op, package, confirmation)
        handle = self.manager().submit(
            JobKind.ADMIN_OP, device_serial=serial, plan=plan,
            params_summary={"device": serial, "op": op, "package": package},
        )
        return _job_payload(handle)

    # ------------------------------------------------------------------ #
    # methods: forensics
    # ------------------------------------------------------------------ #

    def _forensics_case_create(self, params: dict) -> dict:
        serial = _require_serial(params)
        manifest = self._registry().forensics(serial).create_case(
            device_serial=serial,
            case_name=str(params.get("case_name", "")),
            note=str(params.get("note", "")),
            device_model=params.get("device_model"),
            android_version=params.get("android_version"),
        )
        return model_to_dict(manifest)

    def _forensics_load_case(self, params: dict) -> dict:
        case_id = str(params.get("case_id", "")).strip()
        if not case_id:
            raise InputValidationError(
                "case_id must be a non-empty string", {"field": "case_id"})
        return model_to_dict(self._registry().forensics(None).load_case(case_id))

    def _forensics_op(self, params: dict) -> dict:
        serial = _require_serial(params)
        op = str(params.get("op", ""))
        call_kwargs = dict(params.get("kwargs") or {})
        service = self._registry().forensics(serial)

        def _runner(context: Any = None) -> Any:
            if op == "create_case":
                return service.create_case(
                    device_serial=serial,
                    case_name=call_kwargs.get("case_name", ""),
                    note=call_kwargs.get("note", ""),
                    device_model=call_kwargs.get("device_model"),
                    android_version=call_kwargs.get("android_version"),
                )
            case_id = call_kwargs.get("case_id")
            if not case_id:
                raise InputValidationError(
                    "forensics op requires case_id", {"field": "case_id"})
            manifest = service.load_case(case_id)
            if op == "extract_app_data":
                return service.extract_app_data_files(
                    package=call_kwargs["package"],
                    sources=tuple(call_kwargs.get(
                        "sources", ("databases", "shared_prefs", "files"))),
                    manifest=manifest,
                    context=context,
                )
            if op == "system_logs":
                return service.extract_system_logs(manifest)
            if op == "installed_packages":
                return service.extract_installed_packages(manifest)
            if op == "running_processes":
                return service.extract_running_processes(manifest)
            if op == "wifi_redacted":
                return service.extract_wifi_networks(manifest)
            if op == "wifi_cleartext":
                return service.extract_wifi_networks(
                    manifest,
                    acknowledge_cleartext_psk=_parse_confirmation(
                        call_kwargs.get("confirmation")),
                )
            if op == "report":
                report_path = service.generate_report(manifest)
                return {"manifest": model_to_dict(manifest),
                        "report_path": str(report_path)}
            raise InputValidationError(
                f"unknown forensics op {op!r}", {"field": "op"})

        plan = forensics_job_plan(_runner, f"forensics {op}")
        summary: dict = {"device": serial, "op": op}
        if call_kwargs.get("case_id"):
            summary["case"] = str(call_kwargs["case_id"])[:64]
        handle = self.manager().submit(
            JobKind.FORENSICS_OP, device_serial=serial, plan=plan,
            params_summary=summary,
        )
        return _job_payload(handle)

    # ------------------------------------------------------------------ #
    # methods: mirroring
    # ------------------------------------------------------------------ #

    def _provisioning_service(self) -> Any:
        """Tool status/provisioning face, independent of the device binding
        (the tools tree is a host concern; no adb path is required)."""
        if self._provisioning_factory is not None:
            return self._provisioning_factory()
        from vscanner.core.paths import tools_dir
        from vscanner.services.tools.manifest import DEFAULT_MANIFEST
        from vscanner.services.tools.provisioning import ToolProvisioningService

        return ToolProvisioningService(tools_dir(), manifest=DEFAULT_MANIFEST)

    def _tools_status(self, params: dict) -> dict:
        tool = _tool_id(params.get("tool"))
        return model_to_dict(self._provisioning_service().tool_status(tool))

    def _tools_provision(self, params: dict) -> dict:
        tool = _tool_id(params.get("tool"))
        from vscanner.services.orchestration import tool_provisioning_plan

        plan = tool_provisioning_plan(self._provisioning_service(), tool)
        handle = self.manager().submit(
            JobKind.TOOL_PROVISIONING, device_serial=None, plan=plan,
            params_summary={"tool": tool.value},
        )
        return _job_payload(handle)

    def _mirror_service(self, serial: str) -> Any:
        cached = self._mirror_clients.get(serial)
        if cached is None:
            cached = self._registry().mirror(serial)
            self._mirror_clients[serial] = cached
        return cached

    def _mirror_status(self, params: dict) -> dict:
        status = self._registry().provisioning().tool_status(ToolId.SCRCPY)
        return model_to_dict(status)

    def _mirror_launch(self, params: dict) -> dict:
        serial = _require_serial(params)
        from vscanner.core.models import MirrorOptions

        options_raw = params.get("options") or {}
        if not isinstance(options_raw, Mapping):
            raise InputValidationError(
                "options must be an object", {"field": "options"})
        options = MirrorOptions(**dict(options_raw))
        handle = self._mirror_service(serial).launch(options)
        return model_to_dict(handle)

    def _mirror_list(self, params: dict) -> list:
        serial = str(params.get("serial") or "")
        handles = self._mirror_service(serial).list_running()
        return [model_to_dict(handle) for handle in handles]

    def _mirror_stop(self, params: dict) -> dict:
        serial = _require_serial(params)
        pid = params.get("pid")
        stopped = self._mirror_service(serial).stop(
            int(pid) if pid is not None else None)
        return {"stopped": list(stopped)}

    # ------------------------------------------------------------------ #
    # methods: demo / doctor / lifecycle
    # ------------------------------------------------------------------ #

    def _demo_bundle(self, params: dict) -> dict:
        # Device-free by design: the demo fixture needs no registry (and so
        # keeps working before an ADB path is configured).
        from vscanner.services.demo import DemoService

        return model_to_dict(DemoService().scan())

    def _doctor_report(self, params: dict) -> dict:
        report = collect_dependency_report()
        return model_to_dict(report)

    def _jobs_active(self, params: dict) -> list:
        manager = self.manager()
        handles = []
        for serial in params.get("serials") or []:
            for handle in manager.active_for_device(str(serial)):
                handles.append(_job_payload(handle))
        return handles

    def _app_shutdown(self, params: dict) -> dict:
        abandoned: Tuple[str, ...] = ()
        if self._manager_obj is not None:
            abandoned = self._manager_obj.shutdown()
            self._manager_obj = None
        return {"abandoned": list(abandoned)}


# --------------------------------------------------------------------------- #
# helpers
# --------------------------------------------------------------------------- #

def _tool_id(raw: Any) -> ToolId:
    if isinstance(raw, ToolId):
        return raw
    try:
        return ToolId(str(raw))
    except ValueError as exc:
        raise InputValidationError(
            "tool must be 'adb' or 'scrcpy'",
            {"field": "tool", "value": str(raw)},
        ) from exc


def _require_serial(params: Mapping[str, Any]) -> str:
    serial = params.get("serial")
    if not isinstance(serial, str) or not serial.strip():
        raise InputValidationError(
            "serial must be a non-empty string", {"field": "serial"})
    return serial.strip()


def _job_payload(handle: JobHandle) -> dict:
    return {
        "job_id": handle.id,
        "kind": handle.kind.value,
        "state": handle.state.value,
        "device_serial": handle.device_serial,
    }


def _parse_confirmation(raw: Any) -> Optional[OperationConfirmation]:
    """Accept an OperationConfirmation, a JSON object, or None.

    The renderer sends ``{reference, confirmed_at}`` where ``confirmed_at`` is
    an ISO-8601 string; the service-side gate re-validates both fields and the
    TTL, so this only reconstructs the token.
    """
    if raw is None:
        return None
    if isinstance(raw, OperationConfirmation):
        return raw
    if not isinstance(raw, Mapping):
        raise InputValidationError(
            "confirmation must be an object with reference and confirmed_at",
            {"field": "confirmation"})
    raw_reference = raw.get("reference")
    reference = raw_reference if isinstance(raw_reference, str) else ""
    confirmed_at = raw.get("confirmed_at")
    if isinstance(confirmed_at, str):
        try:
            confirmed_at = datetime.fromisoformat(confirmed_at)
        except ValueError as exc:
            raise InputValidationError(
                "confirmation.confirmed_at must be an ISO-8601 timestamp",
                {"field": "confirmed_at"}) from exc
    return OperationConfirmation(reference=reference, confirmed_at=confirmed_at)


def _event_payload(event: JobEvent) -> dict:
    """Serialize one frozen job event into JSON-safe data.

    Built field-by-field because ``JobTerminalEvent`` carries a
    ``VScannerError`` instance and arbitrary result payloads, which
    ``dataclasses.asdict`` cannot represent honestly.
    """
    base: dict[str, Any] = {
        "job_id": event.job_id,
        "kind": event.kind.value,
        "seq": event.seq,
        "ts": event.ts,
    }
    if isinstance(event, JobStartedEvent):
        base.update(device_serial=event.device_serial,
                    params_summary=dict(event.params_summary))
    elif isinstance(event, JobProgressEvent):
        base.update(current=event.current, total=event.total,
                    unit=event.unit, context=event.context)
    elif isinstance(event, JobLogChunkEvent):
        base.update(level=event.level, message=event.message)
    elif isinstance(event, JobFindingEvent):
        base.update(finding=model_to_dict(event.finding)
                    if event.finding is not None else None)
    elif isinstance(event, JobSnapshotStreamEvent):
        base.update(payload=model_to_dict(event.payload)
                    if event.payload is not None else None)
    elif isinstance(event, JobTerminalEvent):
        error = event.error
        base.update(
            outcome=event.outcome.value,
            duration_ms=event.duration_ms,
            retriable=event.retriable,
            at_cancellation_point=event.at_cancellation_point,
            result=model_to_dict(event.result)
            if event.result is not None else None,
            error=None if error is None else {
                "kind": type(error).__name__,
                "message": error.message,
                "details": dict(error.details),
            },
        )
    return base


def default_session(notify: Optional[Notifier] = None) -> BridgeSession:
    """Production session: config under the A-07 app-data root."""
    config_service = ConfigService(config_dir() / "config.json")
    return BridgeSession(config_service, notify=notify)
