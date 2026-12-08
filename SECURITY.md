# Security Policy

## Privacy & Local-First Model

Snippetary is designed from the ground up to keep your code and secrets on your own machine:

- **Zero Telemetry:** Snippetary makes no background network requests and collects no analytics, crash dumps, or usage metrics.
- **Local SQLite Storage:** All snippets, folders, tags, and secrets live in a single SQLite file inside your operating system's standard AppData directory (`snippetary.sqlite`).
- **Secrets Handling:**
  - Items marked as **Secret** are masked by default in the editor so values are not exposed while screen-sharing or working in public.
  - Raw secret values are excluded from the SQLite FTS5 full-text search index (only titles, notes, tags, and key/file labels are indexed).
  - Note: Local SQLite storage is unencrypted on disk today and relies on your OS user profile permissions and full-disk encryption (BitLocker, FileVault, or LUKS). If you need encrypted-at-rest secret vaults for highly sensitive production credentials, pair Snippetary with full-disk encryption or a dedicated password manager.

## Reporting a Vulnerability

If you discover a security issue (such as XSS in Markdown rendering, unsafe IPC handling, or unintended secret exposure), please avoid opening a public issue with exploit details. Instead, report it privately via GitHub Security Advisories on the repository so we can coordinate a fix before disclosure.
