# Third-party notices

V-Scanner is MIT-licensed (see `LICENSE`). This file records the major
third-party components it is built on. Versions are those resolved in
the maintainer environment at the time of writing; each upstream
project remains under its own license.

## Python engine, TUI and CLI

| Component | License |
|---|---|
| Rich | MIT |
| Textual | MIT |
| Click | BSD-3-Clause |
| Jinja2 | BSD-3-Clause |
| MarkupSafe | BSD-3-Clause |
| Pygments | BSD-2-Clause |

## Desktop (Electron / React)

| Component | License |
|---|---|
| Electron | MIT |
| React / ReactDOM | MIT |
| Radix UI primitives (`@radix-ui/*`) | MIT |
| Tailwind CSS | MIT |
| Lucide icons | ISC |
| cmdk | MIT |
| Sonner | MIT |
| Zustand | MIT |
| TanStack Table | MIT |
| Recharts | MIT |
| Inter Variable font (`@fontsource-variable/inter`) | SIL Open Font License 1.1 |
| class-variance-authority | Apache-2.0 |
| TypeScript (build-time) | Apache-2.0 |

## Android companion

| Component | License |
|---|---|
| Kotlin + Kotlin Coroutines | Apache-2.0 |
| AndroidX (Compose, Material 3, Navigation, Lifecycle, Room, DataStore) | Apache-2.0 |
| Dagger / Hilt | Apache-2.0 |
| Gson | Apache-2.0 |
| Vico charts | see upstream project license |

## Tools used at runtime (user-provisioned)

ADB (Android SDK Platform-Tools) and scrcpy are **not** bundled source;
the app provisions them from their official upstreams only when the
user explicitly asks (see the Doctor / Mirroring screens), under their
respective licenses (Apache-2.0 suites from Google / Genymobile).
