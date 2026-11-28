# V-Scanner 3.0.0a0 — Alpha Publication Record (2026-11-28)

This record documents the repository owner's decision to publish an **unsigned
alpha pre-release** of V-Scanner 3.0 and the legacy Privacy Guardian Android
companion. It adds to — and does not replace — the Stage 16 final release
report and the release-readiness assessment. The stable-release verdict in
those documents remains **NOT READY**. Sections 1–7 describe the alpha as
published; **§8 records post-publication corrections** (MIT license, document
review, emulator pass and a rebuilt APK).

## 1. Decision and scope

On 2026-11-28 the repository owner authorized publication of:

* the Windows desktop build of V-Scanner 3.0 (`3.0.0a0`), and
* the legacy Android companion APK built from `android/`,

as a GitHub **pre-release** for testing. This is an explicit owner decision to
publish an alpha; it is not a claim that the stable-release conditions have
been met.

The following statements remain true:

* The Stage 16 disposition for a **stable** release is still **NOT READY**.
* The Windows executable and installer are **unsigned**.
* **No LICENSE file is present and no license is granted.**
* Windows 10 execution, a clean-VM install walkthrough and a physical-device
  pass remain unperformed or BLOCKED.
* The Android app is the legacy **Privacy Guardian** codebase, not the 3.0
  host engine, and is not a Play Store release.

## 2. Published artifacts

Release page:
<https://github.com/ToTheBlankWorld/V-Scanner/releases/tag/v3.0.0a0>

| Artifact | File | Size (bytes) | SHA-256 | Signing |
|---|---|---:|---|---|
| Windows installer | `V-Scanner-3.0.0a0-Setup.exe` | 25,021,151 | `1089900a72dec77943a0ad612fcda0a5453eee8813fd126034d8b38d7a2f7f5e` | Unsigned |
| Windows standalone executable | `V-Scanner.exe` (inside the installed app) | 17,178,624 | `dfc0e410509c5d93343d0f8b8f866b7db9c1e110a3c5e599df6f5634a97a8283` | Unsigned |
| Android companion APK | `V-Scanner-Android-1.0.0.apk` | 7,323,543 | `e0117361b998cf7ed0cfe0ebb304b27ee89da3bf614206393fc90fe93b978559` | Alpha key (local, not Play) |
| Checksums | `SHA256SUMS.txt` | 189 | — | — |

The APK hash above is the **current** asset after the §8 crash fix; the hash at
the moment of publication was
`0b1cb0f76434ee3c789e0869566b5ff0b3886a40276fbd8984f0e58f95c480e3`. The
Windows installer was not rebuilt.

The Windows installer is produced by the repository's own pipeline:
Nuitka 4.3.1 standalone compilation with the PySide6 plugin, followed by Inno
Setup 6.7.3. The standalone distribution is validated before the installer is
compiled, and the pipeline runs a clean-environment smoke launch from a path
containing a space outside the repository.

The Android APK is built with the Gradle wrapper (`assembleRelease`), then
signed with a locally generated alpha key and verified with `apksigner`. It is
a sideload-only test build.

## 3. Verification performed for this publication

| Check | Result |
|---|---|
| Windows pipeline preflight | PASS — Python 3.12.10 · Nuitka 4.3.1 · PySide6 6.12.0 · ordered-set 4.1.0 · zstandard 0.25.0 |
| Windows distribution validation + smoke | PASS — 64 files (84.2 MiB); `DESKTOP_SMOKE_OK` from a path containing a space |
| Windows installer compile | PASS — Inno Setup 6.7.3; 25,021,151 bytes |
| Android release build | PASS — Gradle 8.2 · JDK 17.0.21.1 · compileSdk/targetSdk 35 · build-tools 35.0.0 |
| Android APK signature verification | PASS — APK Signature Scheme v2 + v3; RSA-4096 |
| Python test suite | PASS — 992 passed, 2 skipped (101.55 s) |
| Coverage | PASS — 75% of 13,936 statements |
| Ruff | PASS — all checks passed |
| mypy | PASS — no issues in 134 source files |
| Artifact hashes | PASS — installer, APK and `SHA256SUMS.txt` recorded and re-verified |

Every result above is recorded from the actual publication build, not copied
from an earlier candidate. Where a check was not run, this table says so
instead of implying a pass.

## 4. What remains open for a stable release

These are the same conditions recorded by the Stage 16 and release-readiness
documents; publishing an alpha does not close them.

| Condition | State at publication |
|---|---|
| LICENSE file chosen and accepted by the owner | **Absent** — no license is granted |
| Independent, non-author review of user-facing documents | **Not performed** |
| Windows 10 compatibility executed or explicitly scoped out | **BLOCKED** — no Windows 10 environment |
| Clean-VM installation walkthrough | **BLOCKED** — no clean VM |
| Physical Android device pass | **BLOCKED** — no device available |
| Code-signing certificate and signed artifacts | **Absent** — unsigned build |
| Android app distribution decision (Play Store or otherwise) | **Open** — alpha sideload only |
| Dependency lockfile gap | **Open** — recorded in the Stage 16 record |

## 5. Android companion caveat

The `android/` project is the historical **Privacy Guardian** app
(`com.vsecurity.scanner`, version 1.0.0). It is a separate codebase from the
V-Scanner 3.0 host engine and includes an on-device foreground service for
sensor monitoring. It is published here as a convenience alpha for testing:

* it is **not** required by the Windows app;
* it is **not** the 3.0 engine;
* it is **not** a Play Store release;
* it is signed with a locally generated 4096-bit RSA alpha key, so future
  builds will need the same key to upgrade it in place. The signing
  certificate SHA-256 digest is
  `9c59f370c7634672d225764d3a9fc41c9915c85856e893f6fbfd8c30fe265c01`;
  the keystore is held outside this repository and is not published.

The Windows app remains host-side only and does not install an on-device
service.

## 6. Reproduction

Windows (from the repository root, with Python 3.12 and the build extras):

```bash
pip install -e ".[desktop,dev]"
pip install nuitka==4.3.1 ordered-set==4.1.0 zstandard==0.25.0
python -m packaging_windows.build_windows
```

On a Windows console using a legacy code page, set `PYTHONUTF8=1` so the
pipeline's progress output can encode its arrows.

Android (with JDK 17 and Android SDK platform 35 / build-tools 35.0.0):

```bash
cd android
gradlew.bat assembleRelease
```

The release build is unsigned by default; the published APK was signed
separately with a local alpha key and verified with `apksigner verify`.

## 7. Links

* Release: <https://github.com/ToTheBlankWorld/V-Scanner/releases/tag/v3.0.0a0>
* Project site: <https://totheblankworld.github.io/V-Scanner/>
* Stage 16 final release report:
  [`STAGE_16_FINAL_RELEASE_REPORT.md`](STAGE_16_FINAL_RELEASE_REPORT.md)
* Release readiness assessment:
  [`RELEASE_READINESS_REPORT.md`](RELEASE_READINESS_REPORT.md)
* Windows installation guide:
  [`WINDOWS_INSTALLATION.md`](WINDOWS_INSTALLATION.md)

## 8. Post-publication corrections (2026-11-28)

These changes were made after the alpha was published. They do **not**
retroactively change the facts in Sections 1–7; they report the current state
of the repository and the release assets.

### 8.1 MIT license

The owner adopted the **MIT License**. `LICENSE` (Copyright © 2026
ToTheBlankWorld) was added, and the current-facing README, changelog and site
now say MIT. The historical Stage 16 "no license granted" statements are left
intact as records of their time. The license condition for a stable release is
therefore **closed**.

### 8.2 Independent document review

A reviewer agent with fresh context audited README, changelog, this record,
the installation guide, the Stage 16 records and the site copy against the
repository. It found and the maintainer corrected:

* stale Stage 16 gate numbers in the site Hero (now 992 / 75% / 13,936);
* license wording in current-facing pages;
* a Stage 16 report entry presented as current rather than historical;
* a six-vs-seven document count and a "two frontends" wording conflict;
* stale "release candidate" terminology in the installation guide.

The review was **automated and independent of the implementation context**,
but it was not a human sign-off. It is recorded here as an independent review
pass with that limitation stated explicitly.

### 8.3 Android emulator device pass and APK crash fix

A running Android 16 emulator (`Medium_Phone_API_37.0`, ADB serial
`emulator-5554`) was used for a device pass:

* the host engine's `DeviceDiscoveryService` reported the serial as actionable
  with state `DEVICE`;
* the signed APK installed and launched; the dashboard rendered and an app
  scan completed (6 apps, 2 needing attention);
* the first attempt to enable Privacy Guardian crashed the service with
  `lateinit property packageManager has not been initialized` in
  `PrivacyGuardianService.onCreate` — the class declared a field that shadowed
  `Context.packageManager`;
* the field now calls the Context accessor explicitly; the APK was rebuilt,
  re-signed with the same alpha key and verified with APK Signature Scheme v2
  and v3;
* the pass was repeated: Guardian shows **Active / Monitoring sensor access**
  and `dumpsys` confirms `PrivacyGuardianService` as a foreground service.

The current APK SHA-256 is
`e0117361b998cf7ed0cfe0ebb304b27ee89da3bf614206393fc90fe93b978559`
(7,323,543 bytes); `SHA256SUMS.txt` and the release asset were updated to
match. **An emulator is not a physical device** — the physical-device pass
remains open.

### 8.4 Conditions still open for a stable release

| Condition | State now |
|---|---|
| LICENSE file chosen and accepted by the owner | **CLOSED** — MIT, see §8.1 |
| Independent review of user-facing documents | **CLOSED with limitation** — automated fresh-context review, not human sign-off (§8.2) |
| Windows 10 compatibility | **BLOCKED** — no Windows 10 environment |
| Clean-VM installation walkthrough | **BLOCKED** — no VM or admin rights to provision one |
| Physical Android device pass | **OPEN** — emulator pass completed (§8.3), physical device not available |
| Code-signing certificate and signed artifacts | **OPEN** — owner deferred signing; Windows build remains unsigned |

No stable release is claimed. The alpha pre-release and tag `v3.0.0a0` remain
the published distribution; the corrected APK is a replacement asset on that
same release.
