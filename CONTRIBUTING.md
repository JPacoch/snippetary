# Contributing to Snippetary

Thanks for your interest in contributing to Snippetary. Contributions of all sizes are welcome, from bug fixes and language definitions to UI refinements and packaging improvements.

## Local Setup

### Prerequisites
- Node.js 20+ and npm
- Rust (stable toolchain via `rustup`)
- Platform WebView runtime:
  - **Windows:** WebView2 (pre-installed on Windows 10/11)
  - **macOS:** Xcode Command Line Tools
  - **Linux:** `libwebkit2gtk-4.1-dev`, `libgtk-3-dev`, `libayatana-appindicator3-dev`, `librsvg2-dev`

### Running Locally

```bash
npm install

# Fast browser UI preview (uses localStorage fallback)
npm run dev

# Full native desktop app with SQLite + FTS5
npm run tauri dev
```

## Testing & Verification

Before opening a pull request, please make sure both the Rust core tests and frontend production build pass:

```bash
cargo test -p snippetary-core
npm run typecheck
npm run build
```

## Guidelines

- **Stay local-first:** Never add telemetry, analytics, or mandatory cloud accounts.
- **Keep the UI calm:** Favor clean typography, generous spacing, and subtle motion over cluttered toolbars.
- **Protect secrets:** Raw values of `secret` items must stay masked by default in the UI and excluded from FTS5 indexing.
- **Keep commits focused:** Separate database schema changes from UI changes where practical.
