# V-Scanner desktop (Electron)

The Windows desktop surface: an Electron shell with a React 19 renderer that
talks to the shared Python engine through a JSON-RPC sidecar
(`vscanner/bridge/`). The engine stays the single source of truth; this
directory is presentation and process management only.

## Layout

```text
src/main/        Electron main process
  index.ts       app lifecycle, hardened BrowserWindow, navigation policy
  backend.ts     spawns the Python sidecar and speaks JSON-RPC over stdio
  ipc.ts         the fixed renderer<->main channel contract
src/preload/     contextBridge surface (the only object the renderer sees)
src/renderer/    React 19 + Tailwind v4 + shadcn/ui screens
electron.vite.config.ts
electron-builder.yml
```

## Development

```bash
# from the repository root, once:
pip install -e ".[dev]"

cd electron
npm install
npm run dev      # Vite renderer + Electron with the Python sidecar
```

In development the sidecar runs as `py -3.12 -m vscanner.bridge` from the
repository root (override the interpreter with `VSCANNER_PYTHON`, or the whole
command with `VSCANNER_BRIDGE_CMD`). An ADB path is configured in Settings.

## Quality gates

```bash
npm run typecheck
npm test
npm run build
```

## Packaging

```powershell
# from the repository root
powershell -File scripts/build-windows.ps1
```

This compiles the sidecar with Nuitka (`packaging_backend/`), builds the
renderer/main bundles and produces the per-user NSIS installer under
`electron/release/` via electron-builder. The packaged app ships
`resources/backend/vscanner-bridge.exe`, so no Python installation is needed on
the target machine.

## Security posture

- `contextIsolation: true`, `sandbox: true`, `nodeIntegration: false`.
- The preload exposes only `invoke`, job-event subscription, backend status
  and app info.
- Navigation away from the app and all new windows are blocked; HTTPS links
  open in the system browser.
- A restrictive CSP is declared in `src/renderer/index.html`.
- No telemetry, no network access beyond explicit tool downloads.
