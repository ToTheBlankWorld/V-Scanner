# V-Scanner project site

The public project site for V-Scanner 3.0: a single-page React app that walks
through the scan pipeline, the product surfaces (desktop, terminal, CLI and
the Android companion), real product screenshots, the honesty rules and the
release record.

Live at **<https://totheblankworld.github.io/V-Scanner/>**.

## Stack

- React 19 + TypeScript
- Vite 8 with `vite-plugin-singlefile`
- Plain CSS in `app/src/styles/app.css` (design tokens live at the top)

The build is deliberately one self-contained `index.html`: no external fonts,
scripts, images or network calls. It opens from disk and deploys as a single
static file.

## Development

```bash
cd site
npm install
npm run dev
```

Vite serves `app/index.html` with the React sources from `app/src/`.

## Build

```bash
npm run build
```

This type-checks, builds `dist/index.html`, and copies the same file to
`site/index.html` as a double-clickable local entry point. Both outputs are
generated and ignored by Git.

## Deploy

The site is published to GitHub Pages from the `gh-pages` branch:

```bash
npm run deploy
```

The deploy script builds the site, commits the generated `index.html` plus
`.nojekyll` to `gh-pages`, and pushes it. GitHub Pages is configured to serve
that branch at the root.

One-time repository setup (already done): **Settings → Pages → Build and
deployment → Source: Deploy from a branch → `gh-pages` / `(root)`**.

## Content rules

- The Screens gallery holds real product captures (Electron + Android
  companion); interface panes elsewhere are reconstructions of documented
  screens, and the page says so.
- Gate numbers come from the a5 verification run (2026-12-10); the Stage 16
  record is retained in the repository. The site links to the published
  **alpha pre-release** (`v3.0.0a5`) and says plainly that the stable-release
  verdict is still NOT READY. The Windows build is unsigned; the project is
  MIT licensed.
- The Android APK is the redesigned Privacy Guardian companion (signed
  release build, emulator-verified), a separate codebase from the 3.0 host
  engine. Do not describe it as the 3.0 app.
- If the release record changes, update `app/src/data.ts` and the
  hero/release copy together so the site cannot drift from the repository.
