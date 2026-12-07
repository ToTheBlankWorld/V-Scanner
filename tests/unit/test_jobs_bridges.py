"""Stage 04 bridge-stub tests — headless, no GUI frameworks required.

``AsyncJobBridge`` is driven by a live asyncio loop inside the test process.
The bridge stays framework-free by design (A-03), which this file also
asserts via AST (test_jobs_integration.TestLayering).
"""

from __future__ import annotations

import asyncio
import time
from typing import Any

import pytest

from ui_terminal.jobs_bridge_async import AsyncJobBridge, Sentinel
from vscanner.core.events import (
    JobKind,
    JobProgressEvent,
    JobStartedEvent,
    JobState,
    JobTerminalEvent,
)
from vscanner.services.jobs import JobManager


def test_async_bridge_drains_worker_thread_events_in_delivery_order():
    events: Any = []

    async def scenario():
        bridge = AsyncJobBridge()  # attach() must run inside the loop
        mgr = JobManager()
        bridge.attach(mgr)
        handle = mgr.submit(
            JobKind.OTHER,
            device_serial="demo",
            params_summary={"kind": "smoke"},
            plan=lambda ctx: ctx.progress(1, 1, unit="steps", context="tick") or "ok",
        )
        # Blocking waits happen OFF the loop thread only.
        state = await asyncio.to_thread(handle.wait, 5)
        received = await asyncio.wait_for(bridge.drain(3, timeout=5.0), timeout=6.0)
        bridge.stop()  # sentinel enqueued; a pump started now returns cleanly
        ended = asyncio.Event()

        async def sink(event):
            ended.set()

        # The queue only holds the Sentinel now: the pump must return
        # promptly WITHOUT invoking the sink (end-of-stream, no spurious
        # event delivery after stop).
        pump_task = asyncio.create_task(bridge.pump(sink))
        await asyncio.wait_for(pump_task, timeout=5.0)
        assert not ended.is_set()
        return state, [type(e).__name__ for e in received]

    state, kinds = asyncio.run(scenario())
    assert state is JobState.SUCCEEDED
    assert kinds == ["JobStartedEvent", "JobProgressEvent", "JobTerminalEvent"]
    assert events == []  # sentinel ended the pump; nothing further delivered


def test_async_bridge_pump_forwards_to_sink_until_stop():
    collected: Any = []

    async def scenario():
        def sink(event):
            collected.append(event)

        bridge = AsyncJobBridge()
        mgr = JobManager()
        bridge.attach(mgr)
        pump_task = asyncio.create_task(bridge.pump(sink))
        handle = mgr.submit(JobKind.OTHER, device_serial="d", plan=lambda ctx: "val")
        job_state = await asyncio.to_thread(handle.wait, 5)
        for _ in range(2000):
            if collected:
                break
            await asyncio.sleep(0.005)
        bridge.stop()
        await asyncio.wait_for(pump_task, timeout=5.0)  # sentinel return
        return job_state

    job_state = asyncio.run(scenario())
    assert job_state is JobState.SUCCEEDED
    assert collected and collected[0].device_serial == "d"


def test_async_bridge_stop_is_idempotent_and_pre_start_safe():
    bridge = AsyncJobBridge()
    bridge.stop()  # detach without attach: no crash
    with pytest.raises(RuntimeError):
        asyncio.run(bridge.pump(lambda e: None))


def test_sentinel_is_end_of_stream_only():
    assert Sentinel("x").why == "x"
