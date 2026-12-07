<div align="center">

<img src="assets/vscanner-icon.png" alt="V-Scanner icon" width="112" />

# V-Scanner

### 3.0 · Android security & privacy auditing from your Windows PC

**Local-only. No telemetry. No account. Honest about what it cannot verify.**

[![Alpha pre-release](https://img.shields.io/badge/status-alpha%20pre--release-orange)](https://github.com/ToTheBlankWorld/V-Scanner/releases/tag/v3.0.0a0)
[![Platform](https://img.shields.io/badge/platform-Windows%2011%20x64-0078D6?logo=windows&logoColor=white)](#requirements)
[![Python](https://img.shields.io/badge/python-3.10%2B-3776AB?logo=python&logoColor=white)](#quick-start)
[![Tests](https://img.shields.io/badge/tests-992%20passed-brightgreen)](#quality-gates)
[![License: MIT](https://img.shields.io/badge/license-MIT-brightgreen)](LICENSE)

[⬇️ **Download the alpha**](https://github.com/ToTheBlankWorld/V-Scanner/releases/tag/v3.0.0a0) ·
[🌐 **Project site**](https://totheblankworld.github.io/V-Scanner/) ·
[📖 **Documentation**](docs/vscanner-3/) ·
[🐛 **Report a bug**](https://github.com/ToTheBlankWorld/V-Scanner/issues)

</div>

---

> [!WARNING]
> **Alpha pre-release — unsigned.** `v3.0.0a0` is an owner-authorized alpha for
> testing, not a stable release. The Windows installer is unsigned, so
> SmartScreen will warn; verify the SHA-256 before running. The project is
> **MIT licensed** — see [`LICENSE`](LICENSE). The Android APK is the legacy
> **Privacy Guardian** companion, a separate codebase from the 3.0 host engine.
> Read the
> [alpha publication record](docs/vscanner-3/ALPHA_PUBLICATION_RECORD.md) before
> installing anything.

## ✨ What V-Scanner does

V-Scanner connects to an Android device over ADB and audits it **from your
Windows computer**:

- 🔍 **Permissions** — installed apps, dangerous permission patterns, weighted
  risk rules and a permission knowledge base.
- 🎯 **SDK age** — each package's `targetSdk` is checked against a dated
  security table, so an old target is a finding rather than a footnote.
- 🧵 **Deep scan** — cleartext `http://` endpoints and credential patterns in
  bundled strings. Credential values are **redacted by construction**.
- 📄 **Reports** — HTML, JSON and text from one scan bundle, verified
  byte-identical across all three surfaces.
- 🕵️ **Forensics** — byte-exact extraction of databases, preferences, logs and
  packages into a case directory with a SHA-256 manifest.
- 📡 **Monitoring** — explicit host-side polls of camera, microphone and
  location state. No daemon is installed on the phone by the 3.0 app.
- 📲 **Mirroring** — scrcpy is used only after you provision and validate it
  in-app, spawned with an argv list rather than a shell string.
- 🛠️ **Guarded admin** — launch, force-stop and uninstall require retyping the
  exact package behind a short-lived confirmation token.
- 🩺 **Doctor** — diagnostics that distinguish a packaged build from a source
  checkout and never tell a packaged user to `pip install` anything.
- 🎭 **Demo mode** — a deterministic offline walkthrough when no device is
  attached.

### What it deliberately does not do

| ❌ Not this | ✅ The honest position |
|---|---|
| Phone-home telemetry | No account, no cloud, no analytics, no log upload. |
| On-device agent in the 3.0 app | The Windows app is host-side only. The legacy APK is separate and optional. |
| “Clean” when a check did not run | An unexecuted check is reported as `UNVERIFIED` with a reason. |
| A fabricated download button | The release page is real; the binaries are unsigned and labelled as alpha. |
| A stable-release claim | The alpha is published; the stable verdict remains NOT READY. |

## ⬇️ Download

The alpha release page carries the Windows installer, the legacy Android
companion APK and a checksum file:

**<https://github.com/ToTheBlankWorld/V-Scanner/releases/tag/v3.0.0a0>**

| Artifact | File | What it is | Notes |
|---|---|---|---|
| 🪟 **Windows installer** | `V-Scanner-3.0.0a0-Setup.exe` | The published 3.0 desktop app (pre-Electron build) | Per-user install, no admin, **unsigned** |
| 📱 **Android companion** | `V-Scanner-Android-1.0.0.apk` | Legacy Privacy Guardian app | Separate codebase, sideload only, alpha-signed |
| 🔐 **Checksums** | `SHA256SUMS.txt` | SHA-256 for every asset | Verify before running |

**Requirements:** Windows 10/11 x64 (verified on Windows 11 x64 build 26200 so
far), an Android device with USB debugging for device features, and optional
ADB/scrcpy provisioned in-app or from your own install.

**Verify the Windows installer before running it:**

```powershell
Get-FileHash .\V-Scanner-3.0.0a0-Setup.exe -Algorithm SHA256
```

Compare the result with `SHA256SUMS.txt` on the release page. If it does not
match, delete the file. The full guide is
[`docs/vscanner-3/WINDOWS_INSTALLATION.md`](docs/vscanner-3/WINDOWS_INSTALLATION.md).

> [!NOTE]
> The Android APK is the historical **Privacy Guardian** app
> (`com.vsecurity.scanner`, version 1.0.0), not the V-Scanner 3.0 engine. It
> includes an on-device foreground service. It is published as a convenience
> alpha for testing, not as a Play Store release and not as a required
> companion for the Windows app. It was built and signature-verified for this
> publication and later device-tested on an Android 16 emulator (install,
> scan and Guardian verified after a crash fix); a **physical-device pass is
> still open**.

## 🖥️ Three surfaces, one engine

| Surface | Start it | Best for |
|---|---|---|
| 🖥️ **Desktop** (Electron) | Installed `V-Scanner.exe`, or `npm run dev` in `electron/` | The full workflow: device pane, scan workspace, findings, reports, monitoring, forensics, mirroring, Doctor |
| ⌨️ **Terminal** (Textual) | `vscanner-tui` | Keyboard-first work, SSH-to-local shells, machines where a GUI is not the point |
| 💻 **Menu CLI** (legacy-compatible) | `python cli/main.py` | The original menu flow and scriptable `list` / `analyze` / `demo` commands |

All three call the same typed engine and produce the same report bytes. The
Electron desktop app talks to the engine through a JSON-RPC sidecar
(`vscanner/bridge/`), the terminal surface uses the engine in-process, and the
legacy CLI is a compatibility shim over the same services.

## ⚙️ How a scan works

```mermaid
flowchart LR
    A[Android device] -->|ADB| B[Device discovery]
    B --> C[Package inventory]
    C --> D[Permission + SDK analysis]
    D --> E[Deep scan: URLs + secrets]
    E --> F[Typed findings]
    F --> G[HTML / JSON / text report]
    F --> H[Desktop / TUI / CLI]
```

1. **Discover** — only devices in state `device` become targets. Offline,
   unauthorised and recovery rows are listed and refused as targets.
2. **Inventory** — third-party or system scope, search, pagination and
   cancellable jobs. Derived labels are marked as derived.
3. **Analyse** — weighted permission rules, the dated SDK table, and host-side
   string extraction. Every check that cannot run becomes `UNVERIFIED`.
4. **Report** — one scan bundle feeds HTML, JSON and text. Export is explicit;
   history stores counters, not copies of your data.

## 🧭 The five honesty rules

| Rule | Meaning | Example |
|---|---|---|
| **R1 · Unknown is a value** | Missing properties render as `unknown`; nothing plausible is invented. | `chrome · unknown` |
| **R2 · Unverified is not clean** | A check that did not run says so and names the reason. | `UNVERIFIED — string extraction unavailable` |
| **R3 · Secrets are redacted on the way out** | Credential patterns keep the location, never the value. | `match: [redacted]` |
| **R4 · Absence is not innocence** | A probe reports `NOT_OBSERVED`; monitoring says it polled, not that it watches continuously. | `NOT_OBSERVED — no active listener` |
| **R5 · Failure speaks** | Cancelled and failed operations say so, including partial forensics cases. | `cancelled · 3 of 11 artifacts recorded` |

These rules are not marketing copy. They are enforced by the engine and
regression-locked by the test suite.

## 📊 Quality gates

Measured on the Electron-migration working tree (2026-12-07). The Stage 16
release-candidate record is retained separately in
[`docs/vscanner-3/`](docs/vscanner-3/); rows about the published alpha
describe that release, not this branch.

| Gate | Result | Reading |
|---|---|---|
| 🧪 Test suite | **681 passed** | Python suite · device-free · 0 failed |
| 🖥️ Renderer tests | **14 passed** | Vitest (React components + job-event store) |
| 📈 Coverage | **66%** | 9,444 statements measured (Python; the Qt desktop code was removed) |
| 🧠 Types | **mypy clean** | 105 source files (engine, TUI, bridge, tests) |
| 🧹 Lint | **ruff clean** | all checks passed |
| 📦 Windows package | **built** | Electron shell + Nuitka-compiled engine sidecar · per-user NSIS installer (unsigned) |
| 📱 Android companion | **built & signed** | legacy Privacy Guardian APK · crash fixed after emulator pass |
| 🤖 Device pass | **emulator** | Android 16 emulator: install, scan and Guardian verified; no physical device |
| 🔏 Code signature | **none** | unsigned Windows build; SmartScreen will warn |
| 🚀 Publication | **alpha pre-release** | `v3.0.0a0` (published installer predates the Electron desktop) |
| 📄 License | **MIT** | [`LICENSE`](LICENSE) added after publication |

The stable-release verdict is still **NOT READY**: the open conditions are a
Windows 10 pass, a clean-VM install walkthrough, a physical Android device pass
and a Windows code-signing certificate. The MIT license and an independent
reviewer pass are now in place; publishing an alpha does not silently close the
remaining conditions.

## 🚀 Quick start (from source)

Requires **Python 3.10+**; the packaging pipeline is verified with **Python
3.12.10**.

```bash
git clone https://github.com/ToTheBlankWorld/V-Scanner.git
cd V-Scanner

py -3.12 -m venv .venv
.venv\Scripts\activate

pip install -e ".[dev]"

# Electron desktop (Node 20+):
cd electron
npm install
npm run dev
```

Run the device-free suite:

```bash
python -m pytest tests -q
ruff check .
mypy
```

Build the project site:

```bash
cd site
npm install
npm run dev      # local preview
npm run build    # single-file dist/index.html
npm run deploy   # publish to the gh-pages branch
```

Rebuild the Windows artifacts (maintainers):

```powershell
powershell -File scripts/build-windows.ps1
```

This compiles the Python bridge with Nuitka (`packaging_backend/`), builds the
Electron renderer, and produces the per-user NSIS installer with
electron-builder. See [`electron/README.md`](electron/README.md) for the
Node, Nuitka and Python prerequisites.

## 🗂️ Repository layout

```text
vscanner/              Typed engine: models, errors, redaction, paths, services
electron/              Electron desktop app (React 19 + Tailwind v4 + shadcn/ui)
ui_terminal/           Textual terminal UI
cli/                   Legacy-compatible menu CLI and Click commands
packaging_backend/     Nuitka compile of the JSON-RPC engine sidecar
android/               Legacy Privacy Guardian companion (separate codebase)
site/                  React/Vite project site (single-file build)
tests/                 Device-free test suite and release-doc contracts
docs/                  Stage reports, architecture, parity and release records
```

## 📚 Documentation

| Document | Why read it |
|---|---|
| [`docs/vscanner-3/ALPHA_PUBLICATION_RECORD.md`](docs/vscanner-3/ALPHA_PUBLICATION_RECORD.md) | What was published, with hashes, signing status and open conditions |
| [`docs/vscanner-3/WINDOWS_INSTALLATION.md`](docs/vscanner-3/WINDOWS_INSTALLATION.md) | Install, verify, provision ADB/scrcpy, upgrade and uninstall |
| [`docs/vscanner-3/STAGE_16_FINAL_RELEASE_REPORT.md`](docs/vscanner-3/STAGE_16_FINAL_RELEASE_REPORT.md) | The stable-release record of record: facts, evidence and disposition |
| [`docs/vscanner-3/RELEASE_READINESS_REPORT.md`](docs/vscanner-3/RELEASE_READINESS_REPORT.md) | Quality gates, artifact provenance, findings ledger and verdict |
| [`docs/vscanner-3/FEATURE_PARITY_MATRIX.md`](docs/vscanner-3/FEATURE_PARITY_MATRIX.md) | Every feature, on every surface, with evidence and honest gaps |
| [`docs/vscanner-3/TARGET_ARCHITECTURE.md`](docs/vscanner-3/TARGET_ARCHITECTURE.md) | One engine, typed models, job events and dependency direction |
| [`docs/vscanner-3/TESTING_STRATEGY.md`](docs/vscanner-3/TESTING_STRATEGY.md) | Suites, faked ADB transports, golden report bytes and gates |
| [`CHANGELOG.md`](CHANGELOG.md) | Version history, including the alpha publication entry |

## 🧱 Requirements

- **Host:** Windows 10/11 x64. The current build is verified on Windows 11 x64
  build 26200; Windows 10 is not yet executed or explicitly scoped out.
- **Target:** Android device with USB debugging for device features.
- **Runtime:** the installed desktop app needs no Python. Source installs need
  Python 3.10+.
- **Tools:** ADB and scrcpy are optional and user-provisioned. The only network
  requests the app can make are the tool downloads you explicitly trigger
  (platform-tools from Google, scrcpy from the upstream Genymobile releases).

## 🔐 Data locations and privacy

| What | Where | Removed by uninstall? |
|---|---|---|
| App | `%LOCALAPPDATA%\Programs\V-Scanner` | Yes |
| Config, reports, history, forensics cases, provisioned tools | `%LOCALAPPDATA%\vscanner` | **No** — retained by default |
| Reports you export | Wherever you chose to save them | Never touched |

No telemetry, no account, no registration, no log files. Findings are redacted
by default; forensic case files are evidence, not redacted findings — do not
share them casually.

## 📄 License

V-Scanner 3.0 is released under the **MIT License**. See
[`LICENSE`](LICENSE) for the full text (Copyright © 2026 ToTheBlankWorld).
The earlier "no license granted" statement described the alpha at publication
time; the owner has since adopted MIT. The historical Stage 16 reports keep
their original wording as a record, and the
[alpha publication record](docs/vscanner-3/ALPHA_PUBLICATION_RECORD.md) §8
tracks the post-publication corrections.

## 🐛 Reporting problems

Open an issue at
**<https://github.com/ToTheBlankWorld/V-Scanner/issues>** with the **Doctor
page output**, your Windows version and the step that failed. Do not paste
device identifiers or sensitive report contents.

---

<div align="center">

**V-Scanner 3.0** · `3.0.0a0` alpha pre-release · built and verified on Windows 11 x64

No account. No telemetry. No cloud.

</div>
