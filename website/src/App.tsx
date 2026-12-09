import { useEffect, useState } from "react";
import {
  Check,
  Copy,
  Cpu,
  Database,
  Download,
  Github,
  HardDrive,
  Keyboard,
  Lock,
  Monitor,
  Moon,
  Sun,
  Terminal,
} from "lucide-react";
import { AppLogo } from "./components/AppLogo";
import { InteractiveAppWindow } from "./components/InteractiveAppWindow";
import { FeatureShowcase } from "./components/FeatureShowcase";
import { useLatestRelease } from "./hooks/useLatestRelease";
import { REPO_URL } from "./data/demoData";

type ThemePreference = "system" | "light" | "dark";

const THEME_STORAGE_KEY = "snippetary.site.theme";

function getInitialThemePref(): ThemePreference {
  try {
    const saved = localStorage.getItem(THEME_STORAGE_KEY);
    if (saved === "system" || saved === "light" || saved === "dark") {
      return saved;
    }
  } catch {
    // default to system
  }
  return "system";
}

const SHORTCUTS = [
  { keys: ["Ctrl", "K"], action: "Open Command Palette (titles, code, #tags, actions)" },
  { keys: ["Ctrl", "N"], action: "Create a new snippet" },
  { keys: ["Ctrl", "Shift", "N"], action: "Create a new masked secret" },
  { keys: ["Ctrl", "Shift", "C"], action: "Copy active fragment or secret value" },
  { keys: ["Alt", "Shift", "S"], action: "Global Quick Capture from clipboard" },
  { keys: ["Ctrl", "B"], action: "Toggle left sidebar" },
  { keys: ["Ctrl", "J"], action: "Toggle Markdown notes drawer" },
  { keys: ["?"], action: "Open keyboard shortcuts overlay" },
];

const BUILD_CMD = `git clone ${REPO_URL}.git
cd snippetary
npm install
npm run tauri build`;

export function App() {
  const [themePref, setThemePref] = useState<ThemePreference>(getInitialThemePref);
  const [copiedCmd, setCopiedCmd] = useState(false);
  const release = useLatestRelease();

  useEffect(() => {
    try {
      localStorage.setItem(THEME_STORAGE_KEY, themePref);
    } catch {
      // ignore storage issues
    }

    const media = window.matchMedia("(prefers-color-scheme: dark)");
    const apply = () => {
      const isDark =
        themePref === "dark" || (themePref === "system" && media.matches);
      document.documentElement.classList.toggle("dark", isDark);
    };

    apply();
    if (themePref === "system") {
      media.addEventListener("change", apply);
      return () => media.removeEventListener("change", apply);
    }
  }, [themePref]);

  const handleCopyBuild = async () => {
    try {
      await navigator.clipboard.writeText(BUILD_CMD);
    } catch {
      // ignore clipboard errors
    }
    setCopiedCmd(true);
    window.setTimeout(() => setCopiedCmd(false), 1600);
  };

  return (
    <div className="min-h-screen flex flex-col overflow-x-clip bg-[var(--bg-canvas)] text-[var(--text-primary)]">
      {/* Minimal Sticky Frosted Glass Header */}
      <header className="glass-nav sticky top-0 z-40 border-b border-[var(--border-hairline)]">
        <div className="max-w-[1080px] mx-auto px-5 h-14 flex items-center justify-between gap-4">
          <a href="#top" className="flex items-center gap-2.5 group">
            <AppLogo size={26} className="rounded-[7px] shadow-xs" />
            <span className="font-semibold text-[15px] tracking-[-0.025em] text-[var(--text-primary)]">
              Snippetary
            </span>
          </a>

          <nav aria-label="Primary navigation" className="hidden md:flex items-center gap-1">
            {[
              { label: "Preview", href: "#preview" },
              { label: "Features", href: "#features" },
              { label: "Shortcuts", href: "#shortcuts" },
              { label: "Download", href: "#download" },
            ].map((link) => (
              <a
                key={link.href}
                href={link.href}
                className="px-3 py-1.5 rounded-md text-[13px] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] ui-transition"
              >
                {link.label}
              </a>
            ))}
          </nav>

          {/* 3-way System / Light / Dark Theme Switcher */}
          <div
            role="group"
            aria-label="Color theme"
            className="inline-flex items-center p-0.5 rounded-lg bg-[var(--bg-sidebar)] border border-[var(--border-hairline)]"
          >
            {(
              [
                { id: "system", label: "System theme", icon: Monitor },
                { id: "light", label: "Light theme", icon: Sun },
                { id: "dark", label: "Dark theme", icon: Moon },
              ] as const
            ).map((opt) => {
              const Icon = opt.icon;
              const active = themePref === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setThemePref(opt.id)}
                  title={opt.label}
                  aria-label={opt.label}
                  aria-pressed={active}
                  className={`pressable w-7 h-7 rounded-md flex items-center justify-center cursor-pointer ${
                    active
                      ? "bg-[var(--bg-elevated)] text-[var(--text-primary)] shadow-2xs border border-[var(--border-hairline)]"
                      : "text-[var(--text-muted)] hover:text-[var(--text-primary)] border border-transparent"
                  }`}
                >
                  <Icon size={13.5} strokeWidth={1.6} />
                </button>
              );
            })}
          </div>
        </div>
      </header>

      <main id="top" className="flex-1">
        {/* Hero Section */}
        <section className="max-w-[1080px] mx-auto px-4 sm:px-5 pt-12 pb-16 sm:pt-24 sm:pb-28">
          <div className="max-w-[680px] mx-auto text-center">
            <h1 className="text-[32px] sm:text-[54px] font-semibold tracking-[-0.04em] leading-[1.08] sm:leading-[1.06] text-[var(--text-primary)] mb-4 sm:mb-5">
              Code snippets and secrets on your device.
            </h1>

            <p className="text-[15px] sm:text-[17px] text-[var(--text-secondary)] leading-relaxed max-w-[560px] mx-auto mb-7 sm:mb-9">
              A calm, local-first desktop app built with Tauri v2, CodeMirror 6 and SQLite FTS5. Zero accounts, zero telemetry, 100% offline.
            </p>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-2.5 sm:gap-3 mb-10 sm:mb-14">
              <a
                href={release.installer.url}
                download={release.installer.name}
                className="pressable inline-flex items-center justify-center gap-2 h-10 px-5 rounded-xl bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white text-[13.5px] font-medium shadow-md"
              >
                <Download size={15} strokeWidth={1.8} />
                <span>Download for Windows</span>
              </a>
              <a
                href={REPO_URL}
                target="_blank"
                rel="noreferrer"
                className="pressable inline-flex items-center justify-center gap-2 h-10 px-5 rounded-xl bg-[var(--bg-sidebar)] border border-[var(--border-strong)] hover:bg-[var(--bg-hover)] text-[var(--text-primary)] text-[13.5px] font-medium"
              >
                <Github size={15} strokeWidth={1.6} />
                <span>Source on GitHub</span>
              </a>
            </div>
          </div>

          {/* Interactive Live App Preview */}
          <div id="preview" className="scroll-mt-20">
            <InteractiveAppWindow />
          </div>
        </section>

        {/* Architecture Pillars Strip */}
        <section className="border-y border-[var(--border-hairline)] bg-[var(--bg-sidebar)]/60">
          <div className="max-w-[1080px] mx-auto px-5 py-12 grid grid-cols-1 md:grid-cols-3 gap-6">
            {[
              {
                icon: Cpu,
                stat: `${release.installer.sizeLabel} Installer`,
                title: "Native Tauri v2, not Electron",
                body: "Rust backend paired with native OS WebView keeps memory low and launches in milliseconds.",
              },
              {
                icon: Database,
                stat: "Sub-10ms Search",
                title: "Bundled SQLite FTS5",
                body: "BM25-ranked full-text indexing across titles, code, notes and #tags with zero cloud latency.",
              },
              {
                icon: Lock,
                stat: "Zero Telemetry",
                title: "Private by architecture",
                body: "Your data stays in one local SQLite file in AppData with portable JSON and Markdown exports.",
              },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.title}
                  className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-5 space-y-2"
                >
                  <div className="flex items-center justify-between">
                    <div className="w-8 h-8 rounded-lg bg-[var(--bg-sidebar)] border border-[var(--border-hairline)] flex items-center justify-center text-[var(--accent)]">
                      <Icon size={16} strokeWidth={1.6} />
                    </div>
                    <span className="text-[11px] font-medium text-[var(--text-muted)]">
                      {item.stat}
                    </span>
                  </div>
                  <h2 className="text-[14.5px] font-semibold tracking-[-0.02em] text-[var(--text-primary)] pt-1">
                    {item.title}
                  </h2>
                  <p className="text-[13px] text-[var(--text-secondary)] leading-relaxed">
                    {item.body}
                  </p>
                </div>
              );
            })}
          </div>
        </section>

        {/* Interactive Feature Showcase */}
        <section id="features" className="scroll-mt-20 max-w-[1080px] mx-auto px-5 py-20 sm:py-24">
          <div className="max-w-[540px] mx-auto text-center mb-10">
            <h2 className="text-[28px] sm:text-[34px] font-semibold tracking-[-0.03em] text-[var(--text-primary)] mb-3">
              Designed to stay out of your way.
            </h2>
            <p className="text-[14.5px] text-[var(--text-secondary)]">
              Explore the core workflows interactively. Every detail is built for speed, data safety and keyboard ergonomics.
            </p>
          </div>

          <FeatureShowcase />
        </section>

        {/* Keyboard Shortcuts */}
        <section
          id="shortcuts"
          className="scroll-mt-20 border-t border-[var(--border-hairline)] bg-[var(--bg-sidebar)]/40"
        >
          <div className="max-w-[820px] mx-auto px-5 py-20">
            <div className="text-center mb-10">
              <div className="inline-flex items-center gap-1.5 text-[12px] font-medium text-[var(--accent)] mb-2">
                <Keyboard size={14} strokeWidth={1.6} />
                <span>Keyboard First</span>
              </div>
              <h2 className="text-[26px] sm:text-[30px] font-semibold tracking-[-0.03em] text-[var(--text-primary)]">
                Built for hands that never leave the home row.
              </h2>
            </div>

            <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] divide-y divide-[var(--border-hairline)] overflow-hidden">
              {SHORTCUTS.map((row) => (
                <div
                  key={row.action}
                  className="px-5 py-3.5 flex items-center justify-between gap-4 hover:bg-[var(--bg-hover)]/50 ui-transition"
                >
                  <span className="text-[13px] text-[var(--text-secondary)]">{row.action}</span>
                  <div className="flex items-center gap-1 shrink-0">
                    {row.keys.map((k) => (
                      <span key={k} className="kbd-cap">
                        {k}
                      </span>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Download & Self-Build */}
        <section id="download" className="scroll-mt-20 max-w-[1080px] mx-auto px-5 py-20 sm:py-24">
          <div className="max-w-[540px] mx-auto text-center mb-12">
            <h2 className="text-[28px] sm:text-[34px] font-semibold tracking-[-0.03em] text-[var(--text-primary)] mb-3">
              Download or build from source.
            </h2>
            <p className="text-[14.5px] text-[var(--text-secondary)]">
              Grab the latest Windows release automatically or compile Snippetary yourself on Windows, macOS, or Linux.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Windows Releases Card (auto-synced with GitHub Latest Release) */}
            <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-sidebar)] p-6 flex flex-col justify-between gap-6">
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <div className="w-9 h-9 rounded-xl bg-[var(--accent-soft)] border border-[var(--accent)]/30 flex items-center justify-center text-[var(--accent)]">
                      <HardDrive size={17} strokeWidth={1.6} />
                    </div>
                    <div>
                      <h3 className="text-[15px] font-semibold text-[var(--text-primary)]">
                        Windows (x64)
                      </h3>
                      <p className="text-[12px] text-[var(--text-muted)]">
                        Windows 10 &amp; 11 / WebView2 built-in
                      </p>
                    </div>
                  </div>
                  <a
                    href={release.releasePageUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="kbd-cap hover:text-[var(--text-primary)] ui-transition"
                  >
                    {release.version}
                  </a>
                </div>

                <div className="space-y-2">
                  <a
                    href={release.installer.url}
                    download={release.installer.name}
                    className="pressable flex items-center justify-between p-3 rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-strong)] hover:border-[var(--accent)]/60"
                  >
                    <div className="min-w-0 pr-3">
                      <div className="text-[13px] font-medium text-[var(--text-primary)] truncate">
                        {release.installer.name}
                      </div>
                      <div className="text-[11.5px] text-[var(--text-muted)]">
                        NSIS Installer (recommended / {release.installer.sizeLabel})
                      </div>
                    </div>
                    <Download size={15} className="text-[var(--accent)] shrink-0" />
                  </a>

                  <a
                    href={release.portable.url}
                    download={release.portable.name}
                    className="pressable flex items-center justify-between p-3 rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-hairline)] hover:border-[var(--border-strong)]"
                  >
                    <div className="min-w-0 pr-3">
                      <div className="text-[13px] font-medium text-[var(--text-primary)] truncate">
                        {release.portable.name}
                      </div>
                      <div className="text-[11.5px] text-[var(--text-muted)]">
                        Portable standalone executable ({release.portable.sizeLabel})
                      </div>
                    </div>
                    <Download size={15} className="text-[var(--text-muted)] shrink-0" />
                  </a>
                </div>
              </div>

              <p className="text-[11.5px] text-[var(--text-muted)] leading-relaxed">
                Open-source releases are unsigned. If Windows SmartScreen prompts on first launch, choose More info and Run anyway, or verify SHA-256 checksums on the{" "}
                <a
                  href={release.releasePageUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="text-[var(--text-secondary)] underline underline-offset-2 hover:text-[var(--text-primary)]"
                >
                  GitHub Release page
                </a>
                .
              </p>
            </div>

            {/* Build from Source Card */}
            <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-sidebar)] p-6 flex flex-col justify-between gap-5">
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <div className="w-9 h-9 rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-hairline)] flex items-center justify-center text-[var(--text-secondary)]">
                      <Terminal size={17} strokeWidth={1.6} />
                    </div>
                    <div>
                      <h3 className="text-[15px] font-semibold text-[var(--text-primary)]">
                        Build from Source
                      </h3>
                      <p className="text-[12px] text-[var(--text-muted)]">
                        Windows, macOS and Linux (Node 20+ &amp; Rust)
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => void handleCopyBuild()}
                    className="pressable inline-flex items-center gap-1 h-7 px-2.5 rounded-md bg-[var(--bg-canvas)] border border-[var(--border-hairline)] hover:border-[var(--border-strong)] text-[11.5px] text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
                  >
                    {copiedCmd ? (
                      <>
                        <Check size={12} className="text-[var(--success)]" />
                        <span>Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy size={12} />
                        <span>Copy</span>
                      </>
                    )}
                  </button>
                </div>

                <pre className="rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-hairline)] p-4 font-mono text-[12px] leading-relaxed text-[var(--text-secondary)] overflow-x-auto m-0">
                  {BUILD_CMD}
                </pre>
              </div>

              <div className="flex flex-wrap items-center gap-3 text-[12px] text-[var(--text-muted)]">
                <a
                  href={`${REPO_URL}/blob/main/CONTRIBUTING.md`}
                  target="_blank"
                  rel="noreferrer"
                  className="hover:text-[var(--text-primary)] ui-transition"
                >
                  Contributing Guide
                </a>
                <span>/</span>
                <a
                  href={`${REPO_URL}/blob/main/SECURITY.md`}
                  target="_blank"
                  rel="noreferrer"
                  className="hover:text-[var(--text-primary)] ui-transition"
                >
                  Security Policy
                </a>
                <span>/</span>
                <a
                  href={`${REPO_URL}/issues`}
                  target="_blank"
                  rel="noreferrer"
                  className="hover:text-[var(--text-primary)] ui-transition"
                >
                  Report an Issue
                </a>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Clean Architectural Footer (zero overlapping elements across all viewports) */}
      <footer className="relative overflow-hidden border-t border-[var(--border-hairline)] bg-[var(--bg-sidebar)]/70">
        {/* Subtle centered indigo top edge highlight */}
        <div
          className="pointer-events-none absolute top-0 left-1/2 -translate-x-1/2 h-px w-[520px] max-w-full"
          style={{
            background:
              "linear-gradient(90deg, transparent 0%, var(--accent) 50%, transparent 100%)",
            opacity: 0.55,
          }}
        />

        {/* Soft ambient radial atmosphere */}
        <div
          className="pointer-events-none absolute -top-24 left-1/2 -translate-x-1/2 w-[480px] h-48 rounded-full blur-3xl opacity-10"
          style={{
            background: "radial-gradient(ellipse at center, var(--accent) 0%, transparent 70%)",
          }}
        />

        {/* Main Footer Band */}
        <div className="relative max-w-[1080px] mx-auto px-5 py-10 md:py-12">
          <div className="flex flex-col md:grid md:grid-cols-[1.4fr_0.9fr_1fr] lg:grid-cols-[1.4fr_0.9fr_1fr_auto] md:gap-10">
            {/* Brand Column */}
            <div className="pb-7 border-b border-[var(--border-hairline)] md:pb-0 md:border-b-0">
              <div className="flex items-start justify-between gap-4">
                <div className="space-y-3 max-w-[300px]">
                  <a href="#top" className="inline-flex items-center gap-2.5 group">
                    <span className="p-0.5 rounded-[9px] border border-[var(--accent)]/35 bg-[var(--accent-soft)]">
                      <AppLogo size={24} className="rounded-[6px]" />
                    </span>
                    <span className="font-semibold text-[15px] tracking-[-0.025em] text-[var(--text-primary)]">
                      Snippetary
                    </span>
                  </a>
                  <p className="text-[12.5px] text-[var(--text-secondary)] leading-relaxed">
                    Local-first code snippets and masked secrets crafted for speed, focus and complete ownership of your data.
                  </p>
                </div>

                {/* Compact non-overlapping blueprint mark on mobile */}
                <svg
                  aria-hidden="true"
                  viewBox="0 0 120 120"
                  fill="none"
                  className="md:hidden shrink-0 w-[56px] h-[56px] text-[var(--accent)] opacity-35"
                >
                  <rect x="8" y="8" width="104" height="104" rx="28" stroke="currentColor" strokeOpacity="0.45" strokeWidth="1" strokeDasharray="3 3" />
                  <rect x="18" y="18" width="84" height="84" rx="22" stroke="currentColor" strokeWidth="1.5" />
                  <path d="M70 36L50 84" stroke="currentColor" strokeWidth="7" strokeLinecap="round" />
                </svg>
              </div>
            </div>

            {/* Balanced 2-Column Mobile Directory (unwraps into desktop grid via md:contents) */}
            <div className="grid grid-cols-2 gap-6 pt-7 md:pt-0 md:contents">
              {/* Product Links */}
              <div className="space-y-3">
                <div className="text-[11px] font-medium uppercase tracking-[0.07em] text-[var(--text-muted)]">
                  Product
                </div>
                <ul className="space-y-2.5 md:space-y-2 text-[13px] md:text-[12.5px] text-[var(--text-secondary)] list-none p-0 m-0">
                  <li>
                    <a href="#preview" className="hover:text-[var(--text-primary)] ui-transition">
                      Interactive Preview
                    </a>
                  </li>
                  <li>
                    <a href="#features" className="hover:text-[var(--text-primary)] ui-transition">
                      Features
                    </a>
                  </li>
                  <li>
                    <a href="#shortcuts" className="hover:text-[var(--text-primary)] ui-transition">
                      Keyboard Shortcuts
                    </a>
                  </li>
                  <li>
                    <a href="#download" className="hover:text-[var(--text-primary)] ui-transition">
                      Download
                    </a>
                  </li>
                </ul>
              </div>

              {/* Open Source Links */}
              <div className="space-y-3">
                <div className="text-[11px] font-medium uppercase tracking-[0.07em] text-[var(--text-muted)]">
                  Open Source
                </div>
                <ul className="space-y-2.5 md:space-y-2 text-[13px] md:text-[12.5px] text-[var(--text-secondary)] list-none p-0 m-0">
                  <li>
                    <a
                      href={REPO_URL}
                      target="_blank"
                      rel="noreferrer"
                      className="hover:text-[var(--text-primary)] ui-transition"
                    >
                      GitHub Repository
                    </a>
                  </li>
                  <li>
                    <a
                      href={release.releasePageUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="hover:text-[var(--text-primary)] ui-transition"
                    >
                      Releases &amp; Checksums
                    </a>
                  </li>
                  <li>
                    <a
                      href={`${REPO_URL}/blob/main/CONTRIBUTING.md`}
                      target="_blank"
                      rel="noreferrer"
                      className="hover:text-[var(--text-primary)] ui-transition"
                    >
                      Contributing
                    </a>
                  </li>
                  <li>
                    <a
                      href={`${REPO_URL}/blob/main/SECURITY.md`}
                      target="_blank"
                      rel="noreferrer"
                      className="hover:text-[var(--text-primary)] ui-transition"
                    >
                      Security Policy
                    </a>
                  </li>
                  <li>
                    <a
                      href={`${REPO_URL}/blob/main/LICENSE`}
                      target="_blank"
                      rel="noreferrer"
                      className="hover:text-[var(--text-primary)] ui-transition"
                    >
                      MIT License
                    </a>
                  </li>
                </ul>
              </div>
            </div>

            {/* Dedicated Blueprint Wireframe Emblem Cell on Desktop (never overlaps divider or text) */}
            <div className="hidden lg:flex items-center justify-end pl-4">
              <div className="relative flex items-center justify-center">
                <div
                  className="pointer-events-none absolute inset-4 rounded-full blur-2xl opacity-25"
                  style={{ background: "var(--accent)" }}
                />
                <svg
                  aria-hidden="true"
                  viewBox="0 0 220 220"
                  fill="none"
                  className="relative select-none w-[144px] h-[144px] text-[var(--accent)] opacity-30"
                >
                  <defs>
                    <linearGradient id="footer-wire-grad" x1="24" y1="24" x2="196" y2="196" gradientUnits="userSpaceOnUse">
                      <stop offset="0%" stopColor="currentColor" stopOpacity="1" />
                      <stop offset="100%" stopColor="currentColor" stopOpacity="0.25" />
                    </linearGradient>
                  </defs>
                  <line x1="110" y1="10" x2="110" y2="210" stroke="currentColor" strokeOpacity="0.28" strokeDasharray="3 5" />
                  <line x1="10" y1="110" x2="210" y2="110" stroke="currentColor" strokeOpacity="0.28" strokeDasharray="3 5" />
                  <rect
                    x="22"
                    y="22"
                    width="176"
                    height="176"
                    rx="46"
                    stroke="url(#footer-wire-grad)"
                    strokeWidth="1"
                    strokeDasharray="4 4"
                  />
                  <rect
                    x="38"
                    y="38"
                    width="144"
                    height="144"
                    rx="38"
                    stroke="url(#footer-wire-grad)"
                    strokeWidth="1.6"
                  />
                  <path
                    d="M126 71L94 149"
                    stroke="url(#footer-wire-grad)"
                    strokeWidth="12"
                    strokeLinecap="round"
                  />
                </svg>
              </div>
            </div>
          </div>
        </div>

        {/* Full-Width Bottom Craft Bar */}
        <div className="border-t border-[var(--border-hairline)]">
          <div className="max-w-[1080px] mx-auto px-5 py-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 text-[12px] text-[var(--text-muted)]">
            <span>
              Built by{" "}
              <a
                href="https://jakubpacocha.com"
                target="_blank"
                rel="noreferrer"
                className="text-[var(--text-secondary)] hover:text-[var(--text-primary)] ui-transition"
              >
                Jakub Pacocha
              </a>
            </span>
            <span className="font-mono text-[11px] tracking-[-0.01em] text-[var(--text-muted)]">
              Tauri v2 / SQLite FTS5 / Zero Telemetry
            </span>
          </div>
        </div>
      </footer>
    </div>
  );
}

export default App;
