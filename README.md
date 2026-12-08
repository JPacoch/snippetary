# Snippetary

A fast, local-first, privacy-focused desktop code snippet manager built with **Tauri v2**, **React 19**, **TypeScript**, **Tailwind CSS v4**, **CodeMirror 6**, and **SQLite FTS5**.

## Highlights

- **Clean First-Run Experience:** Fresh installations start with an empty workspace and a focused **Welcome Screen** to create your first snippet, add a folder, capture from clipboard, or import an existing JSON backup.
- **3-Pane Minimalist UI:** Collapsible sidebar with nested folders and tags, instant search snippet list, and a distraction-free multi-tab code editor with subtle Apple/Linear-inspired micro-animations.
- **Multi-Fragment Snippets + Dynamic Extensions:** Hold multiple code files per snippet (`Component.tsx`, `styles.css`, `README.md`) across 38 syntax languages. Changing a fragment's language (in the editor, new fragment tabs, or Quick Capture) dynamically updates the file extension, and renaming a file auto-detects its language.
- **Instant Local Search (SQLite FTS5):** Sub-10ms BM25-ranked full-text search across titles, fragment code, Markdown notes, and `#tag` filters — stored locally in AppData with zero telemetry.
- **Keyboard-First Workflow:** `Ctrl+K` Command Palette with direct clipboard copy (`Ctrl+Enter`), `Alt+Shift+S` global Quick Capture, and `300ms` debounced auto-save.
- **Portable Backups:** Export/import the entire library as a clean JSON archive or export individual snippets as Markdown.

## Architecture

- **`crates/snippetary-core/`**: Standalone Rust SQLite + FTS5 storage and domain crate (`rusqlite` bundled, versioned migrations, BM25 FTS5 search, recursive folder filtering, JSON export/import).
- **`src-tauri/`**: Tauri v2 desktop backend exposing native IPC commands, AppData SQLite storage, clipboard & file dialogs, multi-resolution coding-slash app/installer icons, and the global `Alt+Shift+S` Quick-Capture shortcut.
- **`src/`**: React 19 + Zustand + CodeMirror 6 frontend with custom Linear Dark/Light themes, reusable coding-slash squircle logo, Welcome screen, and smooth motion primitives.

## Development & Building

### Web UI Dev Preview
```bash
npm install
npm run dev
```

### Native Desktop Dev (Tauri v2)
Requires Rust and platform WebView prerequisites (WebView2 on Windows, WebKitGTK 4.1 on Linux, Xcode Command Line Tools on macOS):
```bash
npm run tauri dev
```

### Production Builds

**Frontend bundle:**
```bash
npm run build
```

**Native desktop bundle (on the target OS):**
```bash
npm run tauri build
```

**Windows `.exe` + NSIS installer cross-compiled from Linux / WSL2:**
Requires `rustup target add x86_64-pc-windows-msvc`, `cargo-xwin`, and system packages (`nsis lld llvm clang`):
```bash
npm run build:win
```
Outputs:
- Standalone executable: `target/x86_64-pc-windows-msvc/release/snippetary.exe`
- Windows NSIS installer: `target/x86_64-pc-windows-msvc/release/bundle/nsis/Snippetary_0.1.0_x64-setup.exe`

### Rust Core Tests
```bash
cargo test -p snippetary-core
```

## Keyboard Shortcuts

| Shortcut | Action |
| --- | --- |
| `Ctrl+K` / `Cmd+K` | Open Command Palette (search titles, code, notes, `#tags`, or run actions) |
| `Ctrl+N` / `Cmd+N` | Create a new snippet |
| `Ctrl+Shift+C` / `Cmd+Shift+C` | Copy active code fragment to clipboard |
| `Alt+Shift+S` | Global Quick Capture from clipboard |
| `Ctrl+B` / `Cmd+B` | Toggle left sidebar |
| `Ctrl+J` / `Cmd+J` | Toggle Markdown notes drawer |
| `Ctrl+F` / `Cmd+F` | Find inside active code editor |
| `?` | Show keyboard shortcuts |
