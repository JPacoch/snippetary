import { useState } from "react";
import {
  Check,
  Code2,
  Command,
  Copy,
  Eye,
  EyeOff,
  FileCode2,
  KeyRound,
  Search,
  ShieldCheck,
  Zap,
} from "lucide-react";
import { DEMO_LANGUAGES, swapDemoExtension } from "../data/demoData";

type ShowcaseTab = "capture" | "secrets" | "palette" | "fragments";

export function FeatureShowcase() {
  const [activeTab, setActiveTab] = useState<ShowcaseTab>("capture");

  // Quick Capture interactive state
  const [capType, setCapType] = useState<"snippet" | "secret">("snippet");
  const [capFilename, setCapFilename] = useState("snippet.ts");
  const [capLang, setCapLang] = useState("typescript");

  // Secrets FTS5 simulator state
  const [secretProbe, setSecretProbe] = useState("demo_secret_token_998");
  const [secretShown, setSecretShown] = useState(false);
  const [secretCopied, setSecretCopied] = useState(false);

  // Command palette mini demo state
  const [cmdFilter, setCmdFilter] = useState("#rust");

  const tabs: { id: ShowcaseTab; label: string; icon: typeof Zap }[] = [
    { id: "capture", label: "Quick Capture", icon: Zap },
    { id: "secrets", label: "Masked Secrets", icon: KeyRound },
    { id: "palette", label: "Command Palette", icon: Command },
    { id: "fragments", label: "Multi-File Tabs", icon: FileCode2 },
  ];

  const probeLower = secretProbe.trim().toLowerCase();
  const matchesTitleOrTag =
    probeLower.length > 0 &&
    ("production stripe keys .env.production billing".includes(probeLower));
  const matchesRawSecret =
    probeLower.length > 0 &&
    "demo_secret_token_998".includes(probeLower) &&
    !matchesTitleOrTag;

  return (
    <div className="space-y-6">
      {/* Segmented Apple-style Tab Bar */}
      <div className="flex justify-center">
        <div className="inline-flex flex-wrap justify-center items-center gap-1 p-1 rounded-xl bg-[var(--bg-sidebar)] border border-[var(--border-hairline)]">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`pressable inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-[12.5px] cursor-pointer ${
                  active
                    ? "bg-[var(--bg-elevated)] text-[var(--text-primary)] font-medium border border-[var(--border-strong)] shadow-xs"
                    : "text-[var(--text-secondary)] hover:text-[var(--text-primary)] border border-transparent"
                }`}
              >
                <Icon
                  size={13.5}
                  strokeWidth={1.6}
                  className={active ? "text-[var(--accent)]" : "text-[var(--text-muted)]"}
                />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Interactive Stage Card */}
      <div
        key={activeTab}
        className="anim-content-in rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-sidebar)] p-6 sm:p-8 grid grid-cols-1 lg:grid-cols-[1fr_1.15fr] gap-8 items-center"
      >
        {activeTab === "capture" && (
          <>
            <div className="space-y-3">
              <div className="inline-flex items-center gap-1.5 text-[11.5px] font-medium text-[var(--accent)]">
                <Zap size={13} strokeWidth={1.7} />
                <span>Global Hotkey / Alt+Shift+S</span>
              </div>
              <h3 className="text-[22px] font-semibold tracking-[-0.03em] text-[var(--text-primary)]">
                Capture code or secrets from anywhere.
              </h3>
              <p className="text-[13.5px] text-[var(--text-secondary)] leading-relaxed">
                Summon Quick Capture over any editor or browser tab. Toggle between Snippet and Secret, pick a language and watch the filename extension update dynamically without touching the mouse.
              </p>
            </div>

            <div className="rounded-xl border border-[var(--border-strong)] bg-[var(--bg-canvas)] overflow-hidden shadow-xl">
              <div className="h-10 px-3.5 flex items-center justify-between border-b border-[var(--border-hairline)] bg-[var(--bg-sidebar)]">
                <div className="flex items-center gap-2">
                  <Zap size={13.5} className="text-[var(--accent)]" />
                  <span className="text-[12.5px] font-medium text-[var(--text-primary)]">
                    Quick Capture
                  </span>
                </div>
                <div className="flex items-center rounded-md bg-[var(--bg-input)] p-0.5 border border-[var(--border-hairline)]">
                  <button
                    type="button"
                    onClick={() => {
                      setCapType("snippet");
                      if (capFilename === ".env") {
                        setCapLang("typescript");
                        setCapFilename("snippet.ts");
                      }
                    }}
                    className={`pressable inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] cursor-pointer ${
                      capType === "snippet"
                        ? "bg-[var(--bg-elevated)] text-[var(--text-primary)] font-medium"
                        : "text-[var(--text-muted)]"
                    }`}
                  >
                    <Code2 size={11} />
                    Snippet
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setCapType("secret");
                      if (capFilename.startsWith("snippet.")) {
                        setCapLang("ini");
                        setCapFilename(".env");
                      }
                    }}
                    className={`pressable inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] cursor-pointer ${
                      capType === "secret"
                        ? "bg-[var(--bg-elevated)] text-[var(--warning)] font-medium"
                        : "text-[var(--text-muted)]"
                    }`}
                  >
                    <KeyRound size={11} />
                    Secret
                  </button>
                </div>
              </div>

              <div className="p-4 space-y-3">
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <div className="text-[10.5px] text-[var(--text-muted)] mb-1">
                      Filename (updates live)
                    </div>
                    <input
                      type="text"
                      value={capFilename}
                      onChange={(e) => setCapFilename(e.target.value)}
                      aria-label="Quick capture demo filename"
                      className="w-full h-8 px-2.5 rounded-lg bg-[var(--bg-input)] border border-[var(--border-hairline)] text-[12px] font-mono text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
                    />
                  </div>
                  <div>
                    <div className="text-[10.5px] text-[var(--text-muted)] mb-1">
                      Language
                    </div>
                    <select
                      value={capLang}
                      onChange={(e) => {
                        const next = e.target.value;
                        setCapLang(next);
                        setCapFilename((prev) => swapDemoExtension(prev, next));
                      }}
                      aria-label="Quick capture demo language"
                      className="w-full h-8 px-2 rounded-lg bg-[var(--bg-input)] border border-[var(--border-hairline)] text-[12px] text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
                    >
                      {DEMO_LANGUAGES.map((l) => (
                        <option key={l.id} value={l.id} className="bg-[var(--bg-elevated)]">
                          {l.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
                <div className="rounded-lg bg-[var(--bg-sidebar)] border border-[var(--border-hairline)] p-3 font-mono text-[11.5px] text-[var(--text-secondary)]">
                  {capType === "secret"
                    ? "API_SECRET_KEY=••••••••••••••••••••"
                    : `// Saved as ${capFilename} (${capLang})\nexport const ready = true;`}
                </div>
              </div>
            </div>
          </>
        )}

        {activeTab === "secrets" && (
          <>
            <div className="space-y-3">
              <div className="inline-flex items-center gap-1.5 text-[11.5px] font-medium text-[var(--warning)]">
                <ShieldCheck size={13.5} strokeWidth={1.7} />
                <span>Privacy by Default</span>
              </div>
              <h3 className="text-[22px] font-semibold tracking-[-0.03em] text-[var(--text-primary)]">
                Keep keys close, never on screen.
              </h3>
              <p className="text-[13.5px] text-[var(--text-secondary)] leading-relaxed">
                Secrets stay masked until you explicitly reveal them and you can copy values directly without exposing a single character during screen shares. Raw values are excluded from SQLite FTS5 indexing so search only matches titles, labels and tags.
              </p>
            </div>

            <div className="rounded-xl border border-[var(--border-strong)] bg-[var(--bg-canvas)] p-4 space-y-4 shadow-xl">
              <div className="flex items-center justify-between gap-2 pb-3 border-b border-[var(--border-hairline)]">
                <div className="flex items-center gap-2">
                  <KeyRound size={14} className="text-[var(--warning)]" />
                  <span className="text-[13px] font-medium text-[var(--text-primary)]">
                    Production Stripe Keys
                  </span>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setSecretShown((v) => !v)}
                    className="pressable inline-flex items-center gap-1 h-7 px-2.5 rounded-md bg-[var(--bg-sidebar)] border border-[var(--border-hairline)] text-[11.5px] text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
                  >
                    {secretShown ? <EyeOff size={12} /> : <Eye size={12} />}
                    {secretShown ? "Hide" : "Reveal"}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setSecretCopied(true);
                      window.setTimeout(() => setSecretCopied(false), 1400);
                    }}
                    className="pressable inline-flex items-center gap-1 h-7 px-2.5 rounded-md bg-[var(--accent)] text-white text-[11.5px] font-medium cursor-pointer"
                  >
                    {secretCopied ? <Check size={12} /> : <Copy size={11.5} />}
                    {secretCopied ? "Copied" : "Copy"}
                  </button>
                </div>
              </div>

              <div className="rounded-lg bg-[var(--bg-sidebar)] border border-[var(--border-hairline)] p-3 font-mono text-[12px]">
                {secretShown ? (
                  <span className="text-[var(--text-primary)]">
                    BILLING_SECRET_KEY=demo_secret_token_998
                  </span>
                ) : (
                  <span className="tracking-[0.2em] text-[var(--text-muted)]">
                    ••••••••••••••••••••••••••••
                  </span>
                )}
              </div>

              <div className="space-y-1.5">
                <div className="text-[11px] text-[var(--text-muted)]">
                  Test FTS5 Index Safety (try typing &ldquo;Stripe&rdquo; vs &ldquo;demo_secret_token_998&rdquo;):
                </div>
                <div className="flex items-center gap-2 h-8 px-2.5 rounded-lg bg-[var(--bg-input)] border border-[var(--border-hairline)]">
                  <Search size={12.5} className="text-[var(--text-muted)]" />
                  <input
                    type="text"
                    value={secretProbe}
                    onChange={(e) => setSecretProbe(e.target.value)}
                    aria-label="Test FTS5 secret index exclusion"
                    className="flex-1 bg-transparent text-[12px] text-[var(--text-primary)] outline-none"
                  />
                </div>
                <div className="text-[11.5px]">
                  {matchesRawSecret ? (
                    <span className="text-[var(--success)]">
                      0 FTS5 matches: raw secret values are never indexed.
                    </span>
                  ) : matchesTitleOrTag ? (
                    <span className="text-[var(--accent)]">
                      1 match via title/tag metadata (value stays hidden).
                    </span>
                  ) : (
                    <span className="text-[var(--text-muted)]">
                      Type &ldquo;Stripe&rdquo; or &ldquo;demo_secret_token_998&rdquo; to test.
                    </span>
                  )}
                </div>
              </div>
            </div>
          </>
        )}

        {activeTab === "palette" && (
          <>
            <div className="space-y-3">
              <div className="inline-flex items-center gap-1.5 text-[11.5px] font-medium text-[var(--accent)]">
                <Command size={13} strokeWidth={1.7} />
                <span>Keyboard-First / Ctrl+K</span>
              </div>
              <h3 className="text-[22px] font-semibold tracking-[-0.03em] text-[var(--text-primary)]">
                Find and copy in two keystrokes.
              </h3>
              <p className="text-[13.5px] text-[var(--text-secondary)] leading-relaxed">
                Search across titles, code bodies, Markdown notes and `#tag` filters in under 10 milliseconds. Press Enter to jump straight to the editor or Ctrl+Enter to copy the active fragment without leaving the keyboard.
              </p>
              <div className="flex flex-wrap gap-1.5 pt-1">
                {["#rust", "debounce", "stripe", "recursive"].map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setCmdFilter(preset)}
                    className={`pressable px-2.5 py-1 rounded-md text-[11.5px] border cursor-pointer ${
                      cmdFilter === preset
                        ? "bg-[var(--accent-soft)] border-[var(--accent)]/40 text-[var(--text-primary)]"
                        : "bg-[var(--bg-canvas)] border-[var(--border-hairline)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                    }`}
                  >
                    {preset}
                  </button>
                ))}
              </div>
            </div>

            <div className="rounded-xl border border-[var(--border-strong)] bg-[var(--bg-canvas)] overflow-hidden shadow-xl">
              <div className="h-11 px-3.5 flex items-center gap-2 border-b border-[var(--border-hairline)]">
                <Search size={14} className="text-[var(--text-muted)]" />
                <input
                  type="text"
                  value={cmdFilter}
                  onChange={(e) => setCmdFilter(e.target.value)}
                  aria-label="Command palette demo search"
                  className="flex-1 bg-transparent text-[13px] text-[var(--text-primary)] outline-none"
                />
                <span className="kbd-cap">Esc</span>
              </div>
              <div className="p-2 space-y-1">
                {[
                  { title: "SQLite FTS5 Prefix Query", meta: "fts_query.rs / #rust #sqlite", keys: "rust fts5 sqlite" },
                  { title: "Debounced Search Hook", meta: "useDebounce.ts / #react #typescript", keys: "debounce react typescript" },
                  { title: "Production Stripe Keys", meta: ".env.production / #billing", keys: "stripe billing secret" },
                  { title: "Recursive Folder Tree CTE", meta: "folder_tree.sql / #sql #sqlite", keys: "recursive sql cte folder" },
                ]
                  .filter((r) => {
                    const clean = cmdFilter.trim().toLowerCase().replace(/^#/, "");
                    return !clean || r.title.toLowerCase().includes(clean) || r.keys.includes(clean);
                  })
                  .map((r, i) => (
                    <div
                      key={r.title}
                      className={`flex items-center justify-between px-3 py-2 rounded-lg ${
                        i === 0 ? "bg-[var(--bg-active)]" : "hover:bg-[var(--bg-hover)]"
                      }`}
                    >
                      <div>
                        <div className="text-[12.5px] font-medium text-[var(--text-primary)]">
                          {r.title}
                        </div>
                        <div className="text-[11px] text-[var(--text-muted)]">{r.meta}</div>
                      </div>
                      <span className="kbd-cap">Ctrl ↵</span>
                    </div>
                  ))}
              </div>
            </div>
          </>
        )}

        {activeTab === "fragments" && (
          <>
            <div className="space-y-3">
              <div className="inline-flex items-center gap-1.5 text-[11.5px] font-medium text-[var(--accent)]">
                <FileCode2 size={13.5} strokeWidth={1.7} />
                <span>CodeMirror 6 / 38 Languages</span>
              </div>
              <h3 className="text-[22px] font-semibold tracking-[-0.03em] text-[var(--text-primary)]">
                Keep related files together.
              </h3>
              <p className="text-[13.5px] text-[var(--text-secondary)] leading-relaxed">
                Real-world solutions rarely fit in one file. Attach a React component, its stylesheet and Markdown documentation as tabs inside a single snippet, each with independent syntax highlighting and 300ms debounced auto-save.
              </p>
            </div>

            <div className="rounded-xl border border-[var(--border-strong)] bg-[var(--bg-canvas)] overflow-hidden shadow-xl">
              <div className="h-9 px-3 flex items-center gap-1.5 bg-[var(--bg-sidebar)] border-b border-[var(--border-hairline)]">
                {[
                  { name: "Modal.tsx", color: "#3178C6", active: true },
                  { name: "modal.css", color: "#5E6AD2", active: false },
                  { name: "README.md", color: "#8E96A8", active: false },
                ].map((tab) => (
                  <span
                    key={tab.name}
                    className={`inline-flex items-center gap-1.5 px-2.5 h-6 rounded-md text-[11.5px] border ${
                      tab.active
                        ? "bg-[var(--bg-canvas)] text-[var(--text-primary)] border-[var(--border-strong)] font-medium"
                        : "text-[var(--text-muted)] border-transparent"
                    }`}
                  >
                    <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: tab.color }} />
                    {tab.name}
                  </span>
                ))}
              </div>
              <pre className="p-4 font-mono text-[12px] leading-relaxed text-[var(--text-secondary)] overflow-x-auto m-0">
{`export function GlassModal({ children }: Props) {
  return (
    <div className="glass-surface rounded-xl">
      {children}
    </div>
  );
}`}
              </pre>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
