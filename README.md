<div align="center">

<img src="assets/vscanner-icon.png" alt="V-Scanner icon" width="112" />

# V-Scanner

### 3.0 · Android security & privacy auditing from your Windows PC

**Local-only. No telemetry. No account. Honest about what it cannot verify.**

[![Latest release](https://img.shields.io/badge/release-v3.0.0a4%20alpha-orange)](https://github.com/ToTheBlankWorld/V-Scanner/releases/tag/v3.0.0a4)
[![Platform](https://img.shields.io/badge/platform-Windows%2011%20x64%20·%20Android-0078D6?logo=windows&logoColor=white)](#requirements)
[![Python](https://img.shields.io/badge/python-3.12-3776AB?logo=python&logoColor=white)](#quick-start)
[![Tests](https://img.shields.io/badge/tests-692%20passed-brightgreen)](#quality-gates)
[![License: MIT](https://img.shields.io/badge/license-MIT-brightgreen)](LICENSE)

[⬇️ **Download the latest alpha**](https://github.com/ToTheBlankWorld/V-Scanner/releases/tag/v3.0.0a4) ·
[🌐 **Project site**](https://totheblankworld.github.io/V-Scanner/) ·
[📖 **Documentation**](docs/vscanner-3/) ·
[🐛 **Report a bug**](https://github.com/ToTheBlankWorld/V-Scanner/issues)

</div>

---

## 📸 Screenshots

| Windows desktop — Electron | Android companion |
|---|---|
| <img src="assets/screenshots/windows-dashboard.jpg" alt="V-Scanner desktop dashboard" width="520" /> | <img src="assets/screenshots/android-dashboard.png" alt="V-Scanner Android dashboard" width="240" /> |
| <img src="assets/screenshots/windows-scan.jpg" alt="V-Scanner scan workspace" width="520" /> | <img src="assets/screenshots/android-guardian.png" alt="V-Scanner Android guardian" width="240" /> |

## ✨ What V-Scanner does

V-Scanner connects to an Android device over ADB and audits it **from your
Windows computer** — or on-device with the companion app:

- 🔍 **Permissions** — installed apps, dangerous permission patterns, weighted risk rules and a permission knowledge base
- 🎯 **SDK age** — each package's `targetSdk` is checked against a dated security table
- 🧵 **Deep scan** — cleartext `http://` endpoints and credential patterns in bundled strings (credential values **redacted by construction**)
- 📄 **Reports** — HTML, JSON and text from one scan bundle, verified consistent across all three surfaces
- 🕵️ **Forensics** — byte-exact extraction of databases, preferences, logs and packages into a case directory with a SHA-256 manifest
- 📡 **Monitoring** — explicit host-side polls of camera, microphone and location state; on-device, the Privacy Guardian watches sensor access in the background
- 📲 **Mirroring** — scrcpy used only after you provision and validate it in-app, spawned with an argv list rather than a shell string
- 🛠️ **Guarded admin** — launch, force-stop and uninstall require retyping the exact package behind a short-lived confirmation token
- 🩺 **Doctor** — diagnostics that distinguish a packaged build from a source checkout and never tell a packaged user to `pip install` anything
- 🎭 **Demo mode** — a deterministic offline walkthrough when no device is attached

### 🆕 New in 3.0.0a4

- **Desktop:** complete Electron UI overhaul — graphite & brass theme (light + dark), Inter typography, centered titlebar, shadcn/ui components everywhere (combobox scan target, toggle-group severity filter, slider poll interval, alert dialogs), sliding-pill navigation, staggered entrances, animated dashboard readiness ring
- **Android:** full visual redesign matching the desktop — animated score ring and counters, sensor-usage bars, pulsing Guardian orb, staggered lists, unread-alerts badge, refresh-on-resume dashboard
- **TUI & CLI:** matching graphite/brass themes, animated pixel-art `V-SCANNER` banner, TUI light theme (`Ctrl+T`), dashboard last-scan card, monitoring interval selector; CLI Doctor menu entry and `doctor`/`tools` commands
- **Security fix:** WiFi-cleartext confirmation gate bound to its exact reference and validated before touching the device (found by deep emulator testing)
- **New brand icon** — Android head in scan viewfinder brackets, rolled out to the installer, apps, site and docs

### What it deliberately does not do

| ❌ Not this | ✅ The honest position |
|---|---|
| Phone-home telemetry | No account, no cloud, no analytics, no log upload. |
| A fabricated “clean” verdict | An unexecuted check is reported as `UNVERIFIED` with a reason. |
| Continuous surveillance claims | Monitoring says it polled; on-device Guardian is explicit and user-controlled. |
| A stable-release claim | Alphas are published; the stable verdict remains **NOT READY** (see below). |

## ⬇️ Download

**Latest: [v3.0.0a4](https://github.com/ToTheBlankWorld/V-Scanner/releases/tag/v3.0.0a4)** (pre-release)

| Artifact | File | What it is |
|---|---|---|
| 🪟 **Windows installer** | `V-Scanner-3.0.0-alpha.0-Setup.exe` | Electron desktop (React UI + compiled Python engine sidecar), per-user NSIS, **unsigned** |
| 📱 **Android app** | `V-Scanner-Android-1.0.0.apk` | Privacy Guardian companion — redesigned UI, release-signed (new key: uninstall any earlier sideload first) |
| 🔐 **Checksums** | `SHA256SUMS.txt` | SHA-256 for every asset — verify before running |

```powershell
Get-FileHash .\V-Scanner-3.0.0-alpha.0-Setup.exe -Algorithm SHA256
```

Previous alpha (PySide6 desktop build): [v3.0.0a0](https://github.com/ToTheBlankWorld/V-Scanner/releases/tag/v3.0.0a0).

> [!WARNING]
> Alphas are **unsigned** — SmartScreen will warn. The full install/verify guide is in
> [`docs/vscanner-3/WINDOWS_INSTALLATION.md`](docs/vscanner-3/WINDOWS_INSTALLATION.md).
> Earlier alphas (`v3.0.0a0`–`a3`) remain on the releases page; `a0` shipped the
> previous PySide6 desktop.

## 🖥️ Four surfaces, one engine

| Surface | Start it | Best for |
|---|---|---|
| 🖥️ **Desktop** (Electron + TypeScript/React) | Installed `V-Scanner.exe`, or `npm run dev` in `electron/` | Full workflow: devices, scan workspace, findings, reports, monitoring, forensics, mirroring, Doctor |
| ⌨️ **Terminal** (Python/Textual) | `vscanner-tui` | Keyboard-first work with themes, command palette and the animated banner |
| 💻 **Menu CLI** (Python/Rich + Click) | `python cli/main.py` · `python cli/scanner.py doctor` | Original menu flow and scriptable commands, Doctor/tools included |
| 📱 **Android companion** (Kotlin/Compose) | Sideload the APK | On-device scanning + Privacy Guardian background sensor monitoring |

All host surfaces call the same typed Python engine (`vscanner/`) — the desktop
through a JSON-RPC sidecar (`vscanner/bridge/`), the TUI in-process, the CLI via
compatibility adapters — and produce the same report bytes.

<details>
<summary>⌨️ Terminal banner & menu (text preview)</summary>

```
┌  Welcome to                                                             ┐
                                                         █              █
                                                         ██            ██
  █   █      ████  ███   ███  █   █ █   █ █████ ████     ██    █  █    ██
  █   █     █     █   █ █   █ ██  █ ██  █ █     █   █     █   ██████   █
  █   █ ███  ███  █     █████ █ █ █ █ █ █ ████  ████         ████████
   █ █          █ █   █ █   █ █  ██ █  ██ █     █ █         ██████████
    █       ████   ███  █   █ █   █ █   █ █████ █  █        ██  ██  ██
  Android security auditing                                 ██████████
  Local-only · evidence-based · honest unverified states    ██████████
└                                                                         ┘
```

The CLI banner animates (reveal → sweep → mascot blink) on real terminals;
the TUI dashboard carries the same artwork as a looping banner widget.

</details>

## ⚙️ How a scan works

```mermaid
flowchart LR
    A[Android device / emulator] -->|ADB| B[Device discovery]
    B --> C[Package inventory]
    C --> D[Permission + SDK analysis]
    D --> E[Deep scan: URLs + secrets]
    E --> F[Typed findings]
    F --> G[HTML / JSON / text report]
    F --> H[Desktop / TUI / CLI]
```

1. **Discover** — only devices in state `device` become targets; offline/unauthorised rows are listed and refused.
2. **Inventory** — third-party or system scope, search, pagination, cancellable jobs. Derived labels are marked as derived.
3. **Analyse** — weighted permission rules, dated SDK table, host-side string extraction. Checks that cannot run become `UNVERIFIED`.
4. **Report** — one bundle feeds HTML/JSON/text. Export is explicit; history stores counters, not copies of your data.

## 🧭 The five honesty rules

| Rule | Meaning |
|---|---|
| **R1 · Unknown is a value** | Missing properties render as `unknown`; nothing plausible is invented. |
| **R2 · Unverified is not clean** | A check that did not run says so and names the reason. |
| **R3 · Secrets are redacted on the way out** | Credential patterns keep the location, never the value. |
| **R4 · Absence is not innocence** | Probes report `NOT_OBSERVED`; monitoring says it polled, not that it watches continuously. |
| **R5 · Failure speaks** | Cancelled/failed operations say so, including partial forensics cases. |

## 📊 Quality gates

Measured on the current tree (2026-12-09):

| Gate | Result |
|---|---|
| 🧪 Python suite | **692 passed** (device-free, faked ADB transports) |
| 🖥️ Renderer tests | **14 passed** (Vitest) |
| 📈 Coverage | **67%** (9,890 statements, Python) |
| 🧠 Types | **mypy clean** (106 files) · **tsc clean** (Electron) |
| 🧹 Lint | **ruff clean** |
| 📱 Android | Release APK builds green; verified on the Medium emulator (scan, Guardian service, all tabs) |
| 🔏 Code signature | **None** — unsigned Windows build; SmartScreen will warn |
| 🚀 Publication | **Alpha pre-releases** (`a0`–`a4`); stable verdict still **NOT READY** |

Open stable conditions: Windows 10 pass, clean-VM install walkthrough, physical-device pass, Windows code-signing certificate.

## 🚀 Quick start (from source)

**Desktop (Node 20+):**
```bash
pip install -e ".[dev]"        # Python 3.12 engine
cd electron && npm install && npm run dev
```

**TUI:** `vscanner-tui` · **CLI:** `python cli/main.py` or `python cli/scanner.py scan`

**Android companion:**
```bash
cd android && ./gradlew assembleDebug
# Release: configure release.* in gitignored local.properties (see
# android/app/build.gradle signingConfigs), then ./gradlew assembleRelease
```

**Tests:** `py -3.12 -m pytest tests -q` · `ruff check .` · `mypy` · in `electron/`: `npm test && npm run typecheck`

**Windows installer (maintainers):** `powershell -File scripts/build-windows.ps1`
(Nuitka-compiled sidecar + electron-builder NSIS; back up your release keystore!)

## 🗂️ Repository layout

```text
vscanner/            Typed engine: models, errors, redaction, services, JSON-RPC bridge
electron/            Desktop app (Electron + React 19 + Tailwind v4 + shadcn/ui)
ui_terminal/         Textual TUI (graphite/brass + paper themes, animated banner)
cli/                 Legacy menu CLI + Click commands (doctor/tools added)
android/             Privacy Guardian companion (Kotlin, Compose Material 3)
packaging_backend/   Nuitka compile of the engine sidecar
site/                Project site (React/Vite, single-file build)
assets/              Brand icon (SVG master + PNG) and screenshots
tests/               Device-free suites and release-doc contracts
docs/                Stage reports, architecture, parity and release records
```

## 📚 Documentation

| Document | Why read it |
|---|---|
| [`docs/vscanner-3/ALPHA_PUBLICATION_RECORD.md`](docs/vscanner-3/ALPHA_PUBLICATION_RECORD.md) | What was published, with hashes and open conditions |
| [`docs/vscanner-3/WINDOWS_INSTALLATION.md`](docs/vscanner-3/WINDOWS_INSTALLATION.md) | Install, verify, provision ADB/scrcpy, upgrade, uninstall |
| [`docs/vscanner-3/STAGE_16_FINAL_RELEASE_REPORT.md`](docs/vscanner-3/STAGE_16_FINAL_RELEASE_REPORT.md) | Stable-release record of record |
| [`docs/vscanner-3/FEATURE_PARITY_MATRIX.md`](docs/vscanner-3/FEATURE_PARITY_MATRIX.md) | Every feature, every surface, honest gaps |
| [`docs/vscanner-3/TARGET_ARCHITECTURE.md`](docs/vscanner-3/TARGET_ARCHITECTURE.md) | One engine, typed models, job events |
| [`CHANGELOG.md`](CHANGELOG.md) | Version history including a1–a4 |

## 🧱 Requirements

- **Host:** Windows 10/11 x64 (verified on Windows 11 x64 build 26200; Windows 10 pass still open)
- **Target:** Android device/emulator with USB debugging for device features
- **Runtime:** installed desktop needs no Python/Node; source installs need Python 3.12 + Node 20+ (desktop/Android builds)
- **Tools:** ADB and scrcpy are optional and user-provisioned — the only network calls are downloads you explicitly trigger

## 🔐 Data locations and privacy

| What | Where | Removed by uninstall? |
|---|---|---|
| Apps | `%LOCALAPPDATA%\Programs\V-Scanner` · Android app data | Yes |
| Config, reports, history, cases, tools | `%LOCALAPPDATA%\vscanner` | **No** — retained by default |
| Exports you choose | Wherever you saved them | Never touched |

No telemetry, no account, no registration. Forensic case files are evidence — do not share them casually.

## 📄 License

V-Scanner 3.0 is **MIT licensed** — see [`LICENSE`](LICENSE) for the full
MIT terms. Copyright © 2026 ToTheBlankWorld.

## 🐛 Reporting problems

Open an issue with the **Doctor page output**, your Windows version and the failing step. Do not paste device identifiers or sensitive report contents.

---

<div align="center">

**V-Scanner 3.0** · alpha line `3.0.0a4` · built and verified on Windows 11 x64 + Android emulator

No account. No telemetry. No cloud.

</div>
