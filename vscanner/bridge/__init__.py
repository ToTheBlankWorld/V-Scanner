"""JSON-RPC bridge between the Electron desktop app and the typed engine.

The Electron main process spawns this package as a sidecar child process and
speaks line-delimited JSON-RPC 2.0 over stdin/stdout:

* requests  → one JSON object per line on stdin;
* responses → ``result`` or ``error`` with the same ``id``;
* events    → server-initiated ``job.event`` notifications (one per
  :class:`~vscanner.core.events.JobEvent` emitted by the ``JobManager``).

Nothing framework-specific lives here: the package is part of ``vscanner``
and the import-architecture guards still forbid UI imports in the engine.
stdout is reserved for protocol traffic; all logging goes to stderr.
"""

__all__: list[str] = []
