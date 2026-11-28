# Changelog

This project has published **one alpha pre-release** (`v3.0.0a0`, 2026-11-28)
and **no stable release**. The Stage 16 release-candidate record and its
stable-release **NOT READY** verdict remain in force; publishing an unsigned
alpha was a separate owner decision. See
`docs/vscanner-3/ALPHA_PUBLICATION_RECORD.md` for the artifacts, hashes,
post-publication corrections (§8) and remaining open conditions.

## 3.0.0a0 — alpha pre-release (published 2026-11-28)

Published as a GitHub **pre-release**:
<https://github.com/ToTheBlankWorld/V-Scanner/releases/tag/v3.0.0a0>.

**Assets**

* **Windows installer** — `V-Scanner-3.0.0a0-Setup.exe`: the 3.0 desktop app
  (PySide6), Nuitka standalone build wrapped in a per-user Inno Setup
  installer. Unsigned; verify the SHA-256 before running.
* **Android companion** — `V-Scanner-Android-1.0.0.apk`: the legacy Privacy
  Guardian app, a separate codebase from the 3.0 host engine. Sideload only;
  includes an on-device foreground service; not a Play Store release.
* **Checksums** — `SHA256SUMS.txt`: SHA-256 for every published asset.

**What this publication is**

* An owner-authorized alpha for testing. It is marked **pre-release** on
  GitHub and is not a claim that the stable-release conditions are closed.
* The Windows build is **unsigned**; SmartScreen will warn. The Android APK is
  signed with a locally generated alpha key, not a Play Store key.
* The stable-release gaps were unchanged at publication: no LICENSE file and
  no license granted, no independent review of the user-facing documents, no
  Windows 10 execution, no clean-VM install walkthrough, no physical-device
  pass and no code-signing certificate. The post-publication section below
  records which of these were later closed.

**What was built**

The 3.0 line is a ground-up rewrite of the 2.0-era CLI into one audited engine
behind three surfaces, with Windows packaging.

* **Engine** (`vscanner/`): typed core (models, errors, redaction, paths,
  permission KB) + service layer (ADB clients, config, doctor, registry,
  events/jobs, orchestration, scanning, app inventory, reports, history,
  tools provisioning). Byte-identical three-format report output, verified.
* **Job system**: frozen events, cancellation, watchdog timeouts, mutex
  conflict groups, boundary redaction.
* **Terminal UI** (`ui_terminal`, Textual): theme + dashboards, device
  workspace, scanning/findings, reports, monitoring, forensics, mirroring,
  demo, admin.
* **Desktop app** (`ui_desktop`, PySide6): full parity with the TUI and
  honest-by-construction rules; restrained motion + accessibility pass
  (automated WCAG-AA contrast matrix, accessible names, Escape safety).
* **Windows packaging** (`packaging_windows/`): Nuitka standalone
  `V-Scanner.exe` + per-user Inno Setup installer; version derived from the
  `pyproject.toml` authority; installer lifecycle (install/reinstall/uninstall)
  executed on the build host with user data retained on uninstall.
* **Security**: remediations R-01…R-13 recorded and regression-locked; Stage 15
  found and fixed two release-pipeline defects (D1 staging link-follow leak →
  typed link refusal; D2 dist-closure weakness → exactly-one-exe +
  compiled-closure-only rules).
* **Android companion**: the legacy Privacy Guardian app was built with Gradle
  8.2 / JDK 17 / SDK 35, signed with a locally generated alpha key, and
  verified with APK Signature Scheme v2 + v3. It was not device-tested *at
  publication*; see the post-publication emulator pass below.
* **Quality**: publication suite at 992 passed / 2 honest privilege skips;
  coverage TOTAL 75% (13,936 statements); Ruff/mypy/compileall/smoke gates
  green.
* **Known limitations** (release record §11): unsigned artifacts, Windows 10 /
  clean-VM verification BLOCKED (no environment), several interactive GUI
  walkthroughs untested, dependency lockfile gap, no LICENSE file at
  publication, monitoring test flake investigated but not root-caused (never
  reproduced).
* **Packaging note:** Windows VERSIONINFO quadruple `3.0.0.0` is derived from
  `3.0.0a0` (`derive_version_quad()`); `AppVerName`/installer filename keep the
  verbatim prerelease suffix.

## Post-publication updates (2026-11-28)

* **MIT license adopted.** The owner added `LICENSE` (MIT, © 2026
  ToTheBlankWorld). README, site and changelog now say so; the Stage 16
  reports are untouched historical records.
* **Independent document review.** A fresh-context reviewer agent audited the
  public docs; its corrections (stale Hero gates, license wording, historical
  record labelling, document count and surface wording) are applied. This was
  an automated independent review, **not a human sign-off**.
* **Emulator device pass.** The published APK was installed on a running
  Android 16 emulator (`Medium_Phone_API_37.0`); the host engine reported the
  serial as actionable, the app scanned installed apps and Guardian started.
  Enabling Guardian originally crashed with an uninitialized `packageManager`
  in `PrivacyGuardianService.onCreate`; the field now uses the Context accessor
  explicitly. The rebuilt APK was re-signed with the same alpha key, verified
  (v2 + v3), and the pass was repeated successfully. APK SHA-256 is now
  `e0117361b998cf7ed0cfe0ebb304b27ee89da3bf614206393fc90fe93b978559`.
  A **physical-device pass is still open** — an emulator is not a phone.
* **Still open:** Windows 10 execution, clean-VM install walkthrough, physical
  Android device pass and a Windows code-signing certificate. No stable
  release is claimed.

## 3.0.0a0 — release candidate (2026-10-22 record; not published)

The Stage 16 release-candidate record. This entry is retained as history: it
describes the candidate before the alpha publication decision and does not
claim a stable release.

## 2.0 — legacy line

The pre-3.0 CLI-era product (see the 2.0-era git history up to `abdb4cb` and
`TOOLS_SYSTEM.md` / `QUICK_START.md` / `MASTER_README.md`, kept as historical
references). No versioned changelog was maintained for that line.
