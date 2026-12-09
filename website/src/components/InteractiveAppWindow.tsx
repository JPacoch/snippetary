import { useEffect, useMemo, useRef, useState } from "react";
import {
  Check,
  Command,
  Copy,
  Eye,
  EyeOff,
  FileCode2,
  FileText,
  Folder,
  KeyRound,
  Layers,
  Search,
  Star,
  X,
} from "lucide-react";
import {
  DEMO_LANGUAGES,
  INITIAL_DEMO_ITEMS,
  getDemoLang,
  swapDemoExtension,
  type DemoItem,
} from "../data/demoData";
import { AppLogo } from "./AppLogo";
import { CustomSelect } from "./CustomSelect";

type DemoView = "all" | "favorites" | "secrets";

const DESKTOP_DESIGN_WIDTH = 920;
const DESKTOP_DESIGN_HEIGHT = 486;

const DEMO_LANG_OPTIONS = DEMO_LANGUAGES.map((l) => ({
  value: l.id,
  label: l.label,
  color: l.color,
}));

function highlightLine(line: string, lang: string): React.ReactNode {
  if (lang === "ini") {
    const eq = line.indexOf("=");
    if (eq > 0) {
      return (
        <>
          <span className="syn-prop">{line.slice(0, eq)}</span>
          <span className="syn-op">=</span>
          <span className="syn-str">{line.slice(eq + 1)}</span>
        </>
      );
    }
  }
  if (lang === "markdown" && line.startsWith("#")) {
    return <span className="syn-kw font-semibold">{line}</span>;
  }

  const tokens = line.split(/(\s+|"[^"]*"|'[^']*'|[(){}[\].,:;<>]=?|=>)/g).filter(Boolean);
  const keywords = new Set([
    "import",
    "export",
    "from",
    "function",
    "const",
    "return",
    "pub",
    "fn",
    "let",
    "if",
    "else",
    "Some",
    "None",
    "WITH",
    "RECURSIVE",
    "AS",
    "SELECT",
    "FROM",
    "WHERE",
    "IS",
    "NULL",
    "UNION",
    "ALL",
    "INNER",
    "JOIN",
    "ON",
  ]);
  const types = new Set(["Option", "String", "Vec", "T"]);

  return tokens.map((tok, i) => {
    if (tok.startsWith('"') || tok.startsWith("'")) {
      return (
        <span key={i} className="syn-str">
          {tok}
        </span>
      );
    }
    if (keywords.has(tok)) {
      return (
        <span key={i} className="syn-kw">
          {tok}
        </span>
      );
    }
    if (types.has(tok)) {
      return (
        <span key={i} className="syn-type">
          {tok}
        </span>
      );
    }
    if (/^\d+$/.test(tok)) {
      return (
        <span key={i} className="syn-num">
          {tok}
        </span>
      );
    }
    if (/^[(){}[\].,:;<>=-]+$/.test(tok)) {
      return (
        <span key={i} className="syn-op">
          {tok}
        </span>
      );
    }
    return <span key={i}>{tok}</span>;
  });
}

export function InteractiveAppWindow() {
  const [items, setItems] = useState<DemoItem[]>(INITIAL_DEMO_ITEMS);
  const [view, setView] = useState<DemoView>("all");
  const [folderFilter, setFolderFilter] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [selectedId, setSelectedId] = useState<string>(INITIAL_DEMO_ITEMS[0].id);
  const [activeFragId, setActiveFragId] = useState<string>(INITIAL_DEMO_ITEMS[0].fragments[0].id);
  const [notesOpen, setNotesOpen] = useState(false);
  const [revealedIds, setRevealedIds] = useState<Record<string, boolean>>({});
  const [copied, setCopied] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [paletteQuery, setPaletteQuery] = useState("");

  // Measure available width so narrow/mobile viewports cleanly scale the full 3-pane desktop frame
  const stageRef = useRef<HTMLDivElement | null>(null);
  const [containerWidth, setContainerWidth] = useState<number>(DESKTOP_DESIGN_WIDTH);

  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    const update = () => {
      const next = el.clientWidth;
      if (next > 0) setContainerWidth(next);
    };
    update();
    if (typeof ResizeObserver !== "undefined") {
      const ro = new ResizeObserver(update);
      ro.observe(el);
      return () => ro.disconnect();
    }
    window.addEventListener("resize", update);
    return () => window.removeEventListener("resize", update);
  }, []);

  const isScaled = containerWidth < 860;
  const scale = isScaled
    ? Math.max(0.32, Math.min(1, containerWidth / DESKTOP_DESIGN_WIDTH))
    : 1;
  const scaledHeight = Math.ceil(DESKTOP_DESIGN_HEIGHT * scale);

  const folders = ["Frontend", "Rust & SQL", "Infrastructure"];

  const filteredItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    const tokens = q.split(/\s+/).filter(Boolean);
    const hashTags = tokens.filter((t) => t.startsWith("#")).map((t) => t.slice(1));
    const terms = tokens.filter((t) => !t.startsWith("#"));

    return items.filter((item) => {
      if (view === "favorites" && !item.isFavorite) return false;
      if (view === "secrets" && item.itemType !== "secret") return false;
      if (folderFilter && item.folder !== folderFilter) return false;
      for (const ht of hashTags) {
        if (!item.tags.some((t) => t.name.toLowerCase().startsWith(ht))) return false;
      }
      if (terms.length > 0) {
        const hay = [
          item.title,
          item.notes,
          item.tags.map((t) => t.name).join(" "),
          item.fragments
            .map((f) => (item.itemType === "secret" ? f.label : `${f.label} ${f.code}`))
            .join("\n"),
        ]
          .join("\n")
          .toLowerCase();
        for (const term of terms) {
          if (!hay.includes(term)) return false;
        }
      }
      return true;
    });
  }, [items, view, folderFilter, search]);

  const selected =
    filteredItems.find((i) => i.id === selectedId) ??
    filteredItems[0] ??
    items[0];

  const activeFrag =
    selected.fragments.find((f) => f.id === activeFragId) ?? selected.fragments[0];

  const isSecret = selected.itemType === "secret";
  const isRevealed = Boolean(revealedIds[selected.id]);
  const isMasked = isSecret && !isRevealed;

  const selectItem = (item: DemoItem) => {
    setView("all");
    setFolderFilter(null);
    setSelectedId(item.id);
    setActiveFragId(item.fragments[0].id);
    setRevealedIds({});
  };

  const handleLangChange = (nextLang: string) => {
    setItems((prev) =>
      prev.map((item) => {
        if (item.id !== selected.id) return item;
        return {
          ...item,
          fragments: item.fragments.map((f) =>
            f.id === activeFrag.id
              ? { ...f, language: nextLang, label: swapDemoExtension(f.label, nextLang) }
              : f,
          ),
        };
      }),
    );
  };

  const handleCopy = async (text = activeFrag.code) => {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      // ignore clipboard errors in restricted previews
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1500);
  };

  const paletteMatches = useMemo(() => {
    const q = paletteQuery.trim().toLowerCase();
    if (!q) return items;
    const clean = q.replace(/^#/, "");
    return items.filter(
      (i) =>
        i.title.toLowerCase().includes(clean) ||
        i.tags.some((t) => t.name.toLowerCase().includes(clean)) ||
        (i.itemType !== "secret" && i.fragments.some((f) => f.code.toLowerCase().includes(clean))),
    );
  }, [items, paletteQuery]);

  const codeLines = activeFrag.code.split("\n");

  const desktopWindowContent = (
    <div
      style={
        isScaled
          ? {
              width: `${DESKTOP_DESIGN_WIDTH}px`,
              height: `${DESKTOP_DESIGN_HEIGHT}px`,
              transform: `scale(${scale})`,
              transformOrigin: "top left",
            }
          : undefined
      }
      className={`flex flex-col bg-[var(--bg-canvas)] text-left ${
        isScaled
          ? "rounded-[18px] overflow-hidden"
          : "w-full rounded-2xl overflow-hidden border border-[var(--border-strong)] shadow-[0_30px_90px_-20px_rgba(0,0,0,0.65)]"
      }`}
    >
      {/* Window Titlebar */}
      <div className="h-9 px-3.5 flex items-center justify-between bg-[var(--bg-sidebar)] border-b border-[var(--border-hairline)] shrink-0">
        <div className="flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-[#EF5F63]/75" />
          <span className="w-2.5 h-2.5 rounded-full bg-[#F2C94C]/75" />
          <span className="w-2.5 h-2.5 rounded-full bg-[#4CB782]/75" />
        </div>
        <div className="flex items-center gap-1.5 text-[11px] text-[var(--text-muted)]">
          <span className="w-1.5 h-1.5 rounded-full bg-[var(--success)]" />
          <span>Interactive Preview · Try clicking tabs, secrets, or Ctrl K</span>
        </div>
        <div className="w-10" />
      </div>

      {/* Authentic 3-Pane Desktop Body (preserved at all widths via proportional scaling on mobile) */}
      <div
        className={`grid grid-cols-[190px_240px_1fr] relative flex-1 min-h-0 ${
          isScaled ? "" : "min-h-[446px]"
        }`}
      >
        {/* Left Sidebar */}
        <div className="flex flex-col bg-[var(--bg-sidebar)] border-r border-[var(--border-hairline)] p-2.5 select-none">
          <div className="flex items-center gap-2 px-1.5 pb-3 mb-2 border-b border-[var(--border-hairline)]">
            <AppLogo size={20} className="rounded-[5px]" />
            <span className="text-[12.5px] font-semibold tracking-[-0.02em] text-[var(--text-primary)]">
              Snippetary
            </span>
          </div>

          <div className="space-y-0.5 mb-4">
            {(
              [
                { id: "all", label: "All Snippets", icon: Layers, count: items.length },
                {
                  id: "favorites",
                  label: "Favorites",
                  icon: Star,
                  count: items.filter((i) => i.isFavorite).length,
                },
                {
                  id: "secrets",
                  label: "Secrets",
                  icon: KeyRound,
                  count: items.filter((i) => i.itemType === "secret").length,
                },
              ] as const
            ).map((nav) => {
              const Icon = nav.icon;
              const active = !folderFilter && view === nav.id;
              return (
                <button
                  key={nav.id}
                  type="button"
                  onClick={() => {
                    setFolderFilter(null);
                    setView(nav.id);
                  }}
                  className={`pressable w-full flex items-center gap-2 px-2 py-1.5 rounded-md text-[12px] cursor-pointer ${
                    active
                      ? "bg-[var(--bg-active)] text-[var(--text-primary)] font-medium"
                      : "text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
                  }`}
                >
                  <Icon
                    size={13.5}
                    strokeWidth={1.5}
                    className={
                      active
                        ? nav.id === "all"
                          ? "text-[var(--accent)]"
                          : "text-[var(--warning)]"
                        : "text-[var(--text-muted)]"
                    }
                  />
                  <span className="flex-1 text-left">{nav.label}</span>
                  <span className="text-[10.5px] tabular-nums text-[var(--text-muted)]">
                    {nav.count}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="px-2 mb-1 text-[10px] font-medium uppercase tracking-[0.06em] text-[var(--text-muted)]">
            Folders
          </div>
          <div className="space-y-0.5">
            {folders.map((folder) => {
              const active = folderFilter === folder;
              const count = items.filter((i) => i.folder === folder).length;
              return (
                <button
                  key={folder}
                  type="button"
                  onClick={() => {
                    setView("all");
                    setFolderFilter(active ? null : folder);
                  }}
                  className={`pressable w-full flex items-center gap-2 px-2 py-1.5 rounded-md text-[12px] cursor-pointer ${
                    active
                      ? "bg-[var(--bg-active)] text-[var(--text-primary)] font-medium"
                      : "text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
                  }`}
                >
                  <Folder
                    size={13}
                    strokeWidth={1.5}
                    className={active ? "text-[var(--accent)]" : "text-[var(--text-muted)]"}
                  />
                  <span className="flex-1 text-left truncate">{folder}</span>
                  <span className="text-[10.5px] tabular-nums text-[var(--text-muted)]">
                    {count}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Middle Snippet List */}
        <div className="flex flex-col bg-[var(--bg-list)] border-r border-[var(--border-hairline)] min-h-0">
          <div className="p-2 border-b border-[var(--border-hairline)]">
            <div className="flex items-center gap-1.5 h-8 px-2.5 rounded-lg bg-[var(--bg-input)] border border-[var(--border-hairline)] focus-within:border-[var(--accent)] ui-transition">
              <Search size={13} strokeWidth={1.5} className="text-[var(--text-muted)] shrink-0" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search or #tag..."
                aria-label="Search demo snippets"
                className="flex-1 min-w-0 bg-transparent text-[12px] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] outline-none"
              />
              {search ? (
                <button
                  type="button"
                  onClick={() => setSearch("")}
                  className="text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                  aria-label="Clear search"
                >
                  <X size={12} strokeWidth={1.5} />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setPaletteQuery("");
                    setPaletteOpen(true);
                  }}
                  className="pressable kbd-cap cursor-pointer hover:text-[var(--text-primary)]"
                >
                  Ctrl K
                </button>
              )}
            </div>
          </div>

          <div className="p-2 space-y-1 flex-1 overflow-y-auto">
            {filteredItems.length === 0 ? (
              <div className="py-10 text-center text-[11.5px] text-[var(--text-muted)]">
                No matches for &ldquo;{search}&rdquo;
              </div>
            ) : (
              filteredItems.map((item) => {
                const isSel = item.id === selected.id;
                const lang = getDemoLang(item.fragments[0].language);
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => selectItem(item)}
                    className={`pressable relative w-full text-left rounded-lg px-2.5 py-2 border cursor-pointer ${
                      isSel
                        ? "bg-[var(--bg-active)] border-[var(--border-hairline)]"
                        : "bg-transparent border-transparent hover:bg-[var(--bg-hover)]"
                    }`}
                  >
                    {isSel && (
                      <span className="absolute left-0 top-2 bottom-2 w-[2.5px] rounded-r-full bg-[var(--accent)]" />
                    )}
                    <div className="flex items-center justify-between gap-1.5 mb-1">
                      <span className="flex items-center gap-1.5 min-w-0">
                        {item.itemType === "secret" && (
                          <KeyRound size={11.5} strokeWidth={1.6} className="text-[var(--warning)] shrink-0" />
                        )}
                        <span className="text-[12.5px] font-medium text-[var(--text-primary)] truncate">
                          {item.title}
                        </span>
                      </span>
                      {item.isFavorite && (
                        <Star size={11} className="text-[var(--warning)] fill-[var(--warning)] shrink-0" />
                      )}
                    </div>
                    <div className="flex items-center justify-between text-[10.5px]">
                      <span className="inline-flex items-center gap-1.5 text-[var(--text-secondary)]">
                        {item.itemType === "secret" ? (
                          <span className="text-[var(--warning)] font-medium">SECRET</span>
                        ) : (
                          <>
                            <span
                              className="w-1.5 h-1.5 rounded-full"
                              style={{ backgroundColor: lang.color }}
                            />
                            <span>{lang.short}</span>
                          </>
                        )}
                        {item.fragments.length > 1 && (
                          <span className="text-[var(--text-muted)]">
                            · {item.fragments.length} files
                          </span>
                        )}
                      </span>
                      <span className="text-[var(--text-muted)]">{item.updatedAgo}</span>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </div>

        {/* Right Editor Pane */}
        <div className="flex flex-col min-w-0 min-h-0 bg-[var(--bg-canvas)]">
          {/* Title & Tags */}
          <div className="px-4 py-3 border-b border-[var(--border-hairline)] flex items-center justify-between gap-2 shrink-0">
            <div className="flex items-center gap-2 min-w-0">
              {isSecret && (
                <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-[var(--warning)]/12 border border-[var(--warning)]/25 text-[10px] font-medium text-[var(--warning)]">
                  <KeyRound size={10.5} strokeWidth={1.6} />
                  Secret
                </span>
              )}
              <h3 className="text-[15px] font-semibold tracking-[-0.02em] text-[var(--text-primary)] truncate">
                {selected.title}
              </h3>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              {selected.tags.map((tag) => (
                <span
                  key={tag.name}
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10.5px] bg-[var(--bg-hover)] border border-[var(--border-hairline)] text-[var(--text-secondary)]"
                >
                  <span
                    className="w-1.5 h-1.5 rounded-full"
                    style={{ backgroundColor: tag.color }}
                  />
                  {tag.name}
                </span>
              ))}
            </div>
          </div>

          {/* Fragment Tabs & Controls */}
          <div className="h-10 px-3 flex items-center justify-between gap-2 bg-[var(--bg-sidebar)] border-b border-[var(--border-hairline)] shrink-0">
            <div className="flex items-center gap-1 overflow-x-auto min-w-0">
              {selected.fragments.map((frag) => {
                const isActive = frag.id === activeFrag.id;
                const fLang = getDemoLang(frag.language);
                return (
                  <button
                    key={frag.id}
                    type="button"
                    onClick={() => setActiveFragId(frag.id)}
                    className={`pressable inline-flex items-center gap-1.5 h-7 px-2.5 rounded-md text-[11.5px] border shrink-0 cursor-pointer ${
                      isActive
                        ? "bg-[var(--bg-canvas)] text-[var(--text-primary)] border-[var(--border-strong)] font-medium"
                        : "bg-transparent text-[var(--text-secondary)] border-transparent hover:bg-[var(--bg-hover)]"
                    }`}
                  >
                    <span
                      className="w-1.5 h-1.5 rounded-full"
                      style={{ backgroundColor: fLang.color }}
                    />
                    <span>{frag.label}</span>
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              {isSecret && (
                <button
                  type="button"
                  onClick={() =>
                    setRevealedIds((p) => ({ ...p, [selected.id]: !p[selected.id] }))
                  }
                  className="pressable inline-flex items-center gap-1 h-7 px-2 rounded-md text-[11px] bg-[var(--bg-canvas)] border border-[var(--border-hairline)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
                >
                  {isRevealed ? <EyeOff size={12} strokeWidth={1.5} /> : <Eye size={12} strokeWidth={1.5} />}
                  <span>{isRevealed ? "Hide" : "Reveal"}</span>
                </button>
              )}

              <CustomSelect
                value={activeFrag.language}
                options={DEMO_LANG_OPTIONS}
                onChange={handleLangChange}
                ariaLabel="Change demo fragment language"
                size="xs"
                align="right"
              />

              <button
                type="button"
                onClick={() => setNotesOpen((v) => !v)}
                className={`pressable inline-flex items-center gap-1 h-7 px-2 rounded-md text-[11px] border cursor-pointer ${
                  notesOpen
                    ? "bg-[var(--accent-soft)] border-[var(--accent)]/40 text-[var(--text-primary)]"
                    : "bg-[var(--bg-canvas)] border-[var(--border-hairline)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                }`}
              >
                <FileText size={11.5} strokeWidth={1.5} />
                <span>Notes</span>
              </button>

              <button
                type="button"
                onClick={() => void handleCopy()}
                className={`pressable inline-flex items-center gap-1 h-7 px-2.5 rounded-md text-[11px] font-medium cursor-pointer ${
                  copied
                    ? "bg-[var(--success)] text-white"
                    : "bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white"
                }`}
              >
                {copied ? <Check size={12} strokeWidth={2} /> : <Copy size={11.5} strokeWidth={1.6} />}
                <span>{copied ? "Copied" : "Copy"}</span>
              </button>
            </div>
          </div>

          {/* Code Canvas or Masked Secret Shield */}
          <div className="flex-1 min-h-0 flex flex-col justify-between overflow-hidden">
            {isMasked ? (
              <div className="anim-content-in flex-1 flex flex-col items-center justify-center px-6 py-8 text-center">
                <div className="w-10 h-10 rounded-xl bg-[var(--bg-sidebar)] border border-[var(--border-hairline)] flex items-center justify-center text-[var(--warning)] mb-3">
                  <KeyRound size={18} strokeWidth={1.5} />
                </div>
                <div className="font-mono tracking-[0.25em] text-[14px] text-[var(--text-muted)] mb-1.5">
                  ••••••••••••••
                </div>
                <p className="text-[12px] text-[var(--text-secondary)] max-w-[270px] mb-4">
                  Hidden from screen and excluded from full-text search.
                </p>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setRevealedIds({ [selected.id]: true })}
                    className="pressable inline-flex items-center gap-1.5 h-8 px-3 rounded-lg bg-[var(--bg-sidebar)] border border-[var(--border-strong)] text-[12px] text-[var(--text-primary)] hover:bg-[var(--bg-hover)] cursor-pointer"
                  >
                    <Eye size={13} strokeWidth={1.5} />
                    Reveal
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleCopy()}
                    className="pressable inline-flex items-center gap-1.5 h-8 px-3 rounded-lg bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white text-[12px] font-medium cursor-pointer"
                  >
                    {copied ? <Check size={13} strokeWidth={2} /> : <Copy size={12.5} strokeWidth={1.6} />}
                    {copied ? "Copied" : "Copy Value"}
                  </button>
                </div>
              </div>
            ) : (
              <div className="anim-content-in p-4 font-mono text-[12.5px] leading-[1.68] overflow-auto flex-1">
                {codeLines.map((line, idx) => (
                  <div key={idx} className="flex">
                    <span className="w-7 shrink-0 text-right pr-3.5 text-[11px] text-[var(--text-muted)] select-none opacity-60">
                      {idx + 1}
                    </span>
                    <span className="whitespace-pre text-[var(--text-primary)]">
                      {line ? highlightLine(line, activeFrag.language) : " "}
                    </span>
                  </div>
                ))}
              </div>
            )}

            {notesOpen && (
              <div className="anim-drawer-up px-4 py-3 bg-[var(--bg-sidebar)] border-t border-[var(--border-hairline)] text-[12px] text-[var(--text-secondary)] shrink-0">
                <div className="text-[10.5px] font-medium uppercase tracking-[0.06em] text-[var(--text-muted)] mb-1">
                  Markdown Notes
                </div>
                {selected.notes}
              </div>
            )}
          </div>
        </div>

        {/* Interactive In-Window Command Palette Overlay */}
        {paletteOpen && (
          <div
            className="anim-backdrop-in absolute inset-0 z-20 flex items-start justify-center pt-12 px-4 bg-black/45 backdrop-blur-[2px]"
            onMouseDown={(e) => {
              if (e.target === e.currentTarget) setPaletteOpen(false);
            }}
          >
            <div className="anim-modal-in glass-modal w-full max-w-[440px] rounded-xl overflow-hidden">
              <div className="h-11 px-3.5 flex items-center gap-2 border-b border-[var(--border-hairline)]">
                <Search size={14} strokeWidth={1.5} className="text-[var(--text-muted)]" />
                <input
                  autoFocus
                  type="text"
                  value={paletteQuery}
                  onChange={(e) => setPaletteQuery(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Escape") setPaletteOpen(false);
                  }}
                  placeholder="Jump to snippet, secret, or #tag..."
                  className="flex-1 bg-transparent text-[13px] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] outline-none"
                />
                <button
                  type="button"
                  onClick={() => setPaletteOpen(false)}
                  className="kbd-cap cursor-pointer"
                >
                  Esc
                </button>
              </div>
              <div className="p-2 space-y-0.5 max-h-[230px] overflow-y-auto">
                {paletteMatches.map((item) => (
                  <div
                    key={item.id}
                    onClick={() => {
                      selectItem(item);
                      setPaletteOpen(false);
                    }}
                    className="pressable flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg hover:bg-[var(--bg-hover)] cursor-pointer"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      {item.itemType === "secret" ? (
                        <KeyRound size={13.5} strokeWidth={1.5} className="text-[var(--warning)] shrink-0" />
                      ) : (
                        <FileCode2 size={13.5} strokeWidth={1.5} className="text-[var(--accent)] shrink-0" />
                      )}
                      <span className="text-[12.5px] text-[var(--text-primary)] truncate">
                        {item.title}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        void handleCopy(item.fragments[0].code);
                        setPaletteOpen(false);
                      }}
                      className="pressable px-2 py-0.5 rounded bg-[var(--bg-canvas)] border border-[var(--border-hairline)] text-[10.5px] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                    >
                      Copy
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );

  return (
    <div ref={stageRef} className="relative w-full">
      {/* Subtle ambient glow behind app window */}
      <div
        className="pointer-events-none absolute -inset-x-4 -top-6 h-40 sm:h-56 rounded-full blur-3xl opacity-20"
        style={{
          background:
            "radial-gradient(ellipse at center, var(--accent) 0%, transparent 72%)",
        }}
      />

      {isScaled ? (
        <div className="space-y-3">
          {/* Proportionally scaled full 3-pane desktop frame for mobile screens */}
          <div
            style={{ height: `${scaledHeight}px` }}
            className="relative w-full overflow-hidden rounded-xl border border-[var(--border-strong)] bg-[var(--bg-canvas)] shadow-[0_20px_56px_-16px_rgba(0,0,0,0.58)]"
          >
            {desktopWindowContent}
          </div>

          {/* Dedicated touch-friendly mobile controller bar underneath the scaled desktop frame */}
          <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-sidebar)] p-2.5 space-y-2">
            <div className="flex items-center justify-between px-1">
              <span className="text-[11px] font-medium text-[var(--text-muted)]">
                Interactive Desktop Preview
              </span>
              <div className="flex items-center gap-1.5">
                {isSecret && (
                  <button
                    type="button"
                    onClick={() =>
                      setRevealedIds((p) => ({ ...p, [selected.id]: !p[selected.id] }))
                    }
                    className="pressable inline-flex items-center gap-1 h-7 px-2.5 rounded-lg bg-[var(--bg-canvas)] border border-[var(--border-hairline)] text-[11.5px] text-[var(--text-primary)] cursor-pointer"
                  >
                    {isRevealed ? <EyeOff size={12} /> : <Eye size={12} />}
                    <span>{isRevealed ? "Hide" : "Reveal"}</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setPaletteQuery("");
                    setPaletteOpen((v) => !v);
                  }}
                  className="pressable inline-flex items-center gap-1 h-7 px-2.5 rounded-lg bg-[var(--bg-canvas)] border border-[var(--border-hairline)] text-[11.5px] text-[var(--text-primary)] cursor-pointer"
                >
                  <Command size={11.5} className="text-[var(--accent)]" />
                  <span>Ctrl K</span>
                </button>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-1.5">
              {items.map((item) => {
                const active = item.id === selected.id && !paletteOpen;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setPaletteOpen(false);
                      selectItem(item);
                    }}
                    className={`pressable flex items-center gap-1.5 px-2.5 py-2 rounded-lg text-[11.5px] text-left border cursor-pointer ${
                      active
                        ? "bg-[var(--bg-active)] border-[var(--border-strong)] text-[var(--text-primary)] font-medium"
                        : "bg-[var(--bg-canvas)] border-[var(--border-hairline)] text-[var(--text-secondary)]"
                    }`}
                  >
                    {item.itemType === "secret" ? (
                      <KeyRound size={12} className="text-[var(--warning)] shrink-0" />
                    ) : (
                      <FileCode2 size={12} className="text-[var(--accent)] shrink-0" />
                    )}
                    <span className="truncate">{item.title}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      ) : (
        <div className="relative">{desktopWindowContent}</div>
      )}
    </div>
  );
}
