<p align="center">
  <img src="public/favicon.svg" width="76" height="76" alt="Snippetary Logo" />
</p>

<h1 align="center">Snippetary</h1>

<p align="center">
  <strong>A fast, local-first code snippet and secrets manager.</strong>
</p>

<p align="center">
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-MIT-5E6AD2?style=flat-square" alt="MIT License" /></a>
  <img src="https://img.shields.io/badge/Tauri-v2-24C8DB?style=flat-square" alt="Tauri v2" />
  <img src="https://img.shields.io/badge/React-19-61DAFB?style=flat-square" alt="React 19" />
  <img src="https://img.shields.io/badge/SQLite-FTS5-4CB782?style=flat-square" alt="SQLite FTS5" />
  <img src="https://img.shields.io/badge/telemetry-zero-14151A?style=flat-square" alt="Zero Telemetry" />
</p>

<p align="center">
  Free, open source and 100% offline. No accounts, no subscriptions, no cloud lock-in.<br />
  <a href="https://snippetary.jakubpacocha.com">snippetary.jakubpacocha.com</a> / <a href="https://github.com/JPacoch/snippetary/releases/latest">Download Latest Release</a>
</p>

---

## Why Snippetary

Most snippet managers either feel like sluggish Electron apps stuffed with toolbars, or lock your personal knowledge behind paid cloud sync. **Snippetary** takes the opposite path: a tiny native **Tauri v2** desktop binary backed by local **SQLite FTS5**, wrapped in a calm, distraction-free 3-pane interface built for speed and craft.

- **Multi-fragment snippets:** Group related files inside one snippet (`Component.tsx`, `styles.css`, `README.md`) across 38 syntax languages with **CodeMirror 6**.
- **Built-in Secrets storage:** Store API keys, tokens and `.env` blocks as a dedicated **Secret** type. Values stay masked by default with 1-click Copy (without revealing on screen) and are excluded from FTS5 indexing.
- **Sub-10ms local search:** Instant BM25-ranked full-text search across titles, code, Markdown notes and `#tag` filters via SQLite FTS5.
- **Keyboard-first workflow:** `Ctrl+K` Command Palette with direct clipboard copy (`Ctrl+Enter`), global `Alt+Shift+S` Quick Capture from anywhere and `300ms` debounced auto-save.
- **Own your data:** Everything lives in one local SQLite file in your OS AppData folder, with 1-click JSON backup/restore and single-snippet Markdown export.

## Keyboard Shortcuts

| Shortcut | Action |
| --- | --- |
| `Ctrl+K` / `Cmd+K` | Open Command Palette (search titles, code, `#tags`, or actions) |
| `Ctrl+N` / `Cmd+N` | Create a new snippet |
| `Ctrl+Shift+N` / `Cmd+Shift+N` | Create a new secret |
| `Ctrl+Shift+C` / `Cmd+Shift+C` | Copy active code fragment or secret value |
| `Alt+Shift+S` | Global Quick Capture from clipboard |
| `Ctrl+B` / `Cmd+B` | Toggle left sidebar |
| `Ctrl+J` / `Cmd+J` | Toggle Markdown notes drawer |
| `Ctrl+F` / `Cmd+F` | Find inside active editor |
| `?` | Open keyboard shortcuts overlay |

## Architecture

- **Database:** Local SQLite (`rusqlite` bundled, WAL mode) with versioned migrations (`folders`, `snippets` with `item_type`, `fragments`, `tags`, `snippet_tags` and `snippets_fts`).
- **Privacy & Security:** Zero outbound network traffic. See [SECURITY.md](SECURITY.md) for details on how secrets and local storage are handled.

## Build & Run Yourself

### Prerequisites
- **Node.js** 20+ and `npm`
- **Rust** stable toolchain (`rustup`)
- **Platform WebView:**
  - **Windows:** WebView2 (built into Windows 10/11)
  - **macOS:** Xcode Command Line Tools
  - **Linux:** `libwebkit2gtk-4.1-dev`, `libgtk-3-dev`, `libayatana-appindicator3-dev`, `librsvg2-dev`

### Development

```bash
git clone https://github.com/JPacoch/snippetary.git
cd snippetary
npm install

# Run the native desktop app (SQLite + FTS5 + global shortcuts)
npm run tauri dev

# Preview the desktop frontend in a browser
npm run dev

# Preview the project website locally (deployed on Vercel)
npm run dev:site
```

### Building Releases

**Native installer for your current OS:**
```bash
npm run tauri build
```

**Cross-compiling Windows `.exe` + NSIS installer from Linux / WSL2:**
```bash
rustup target add x86_64-pc-windows-msvc
cargo install --locked cargo-xwin
sudo apt update && sudo apt install -y nsis lld llvm clang

npm run build:win
```

Build outputs:
- Standalone binary: `target/x86_64-pc-windows-msvc/release/snippetary.exe`
- Windows installer: `target/x86_64-pc-windows-msvc/release/bundle/nsis/Snippetary_0.1.0_x64-setup.exe`

### Running Tests

```bash
cargo test -p snippetary-core
npm run typecheck
npm run build
npm run build:site
```

## Contributing & License

Contributions, bug reports and ideas are welcome. See [CONTRIBUTING.md](CONTRIBUTING.md) to get started.

Released under the [MIT License](LICENSE).
