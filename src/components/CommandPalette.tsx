import { useEffect, useMemo, useRef, useState } from "react";
import {
  Check,
  Copy,
  CornerDownLeft,
  Download,
  FileCode2,
  FileText,
  FolderPlus,
  KeyRound,
  Keyboard,
  Moon,
  PanelLeft,
  Plus,
  RotateCcw,
  Search,
  SlidersHorizontal,
  Sun,
  Upload,
  Zap,
} from "lucide-react";
import { useSnippetStore } from "../store/useSnippetStore";
import { api } from "../lib/ipc";
import { getLanguageDef } from "../lib/languages";
import { AnimatedModal } from "./AnimatedModal";
import type { Snippet } from "../types/snippet";

interface PaletteAction {
  id: string;
  label: string;
  hint?: string;
  shortcut?: string;
  icon: typeof Plus;
  run: () => void;
}

type PaletteEntry =
  | { kind: "snippet"; snippet: Snippet }
  | { kind: "action"; action: PaletteAction };

export function CommandPalette() {
  const {
    commandPaletteOpen,
    theme,
    notesOpen,
    editorWidthMode,
    setCommandPaletteOpen,
    selectSnippet,
    setView,
    createSnippet,
    createSecret,
    requestNewFolder,
    toggleTheme,
    toggleSidebar,
    setEditorWidthMode,
    resetLayout,
    setNotesOpen,
    exportLibrary,
    importLibrary,
    setQuickCaptureOpen,
    setShortcutsModalOpen,
    pushToast,
  } = useSnippetStore();

  const [query, setQuery] = useState("");
  const [results, setResults] = useState<Snippet[]>([]);
  const [activeIndex, setActiveIndex] = useState(0);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const actions: PaletteAction[] = useMemo(
    () => [
      {
        id: "new-snippet",
        label: "New Snippet",
        hint: "Create an empty snippet",
        shortcut: "Ctrl N",
        icon: Plus,
        run: () => {
          setCommandPaletteOpen(false);
          void createSnippet();
        },
      },
      {
        id: "new-secret",
        label: "New Secret",
        hint: "Store masked keys or .env values",
        shortcut: "Ctrl Shift N",
        icon: KeyRound,
        run: () => {
          setCommandPaletteOpen(false);
          void createSecret();
        },
      },
      {
        id: "new-folder",
        label: "New Folder",
        hint: "Create a folder in sidebar",
        icon: FolderPlus,
        run: () => {
          setCommandPaletteOpen(false);
          requestNewFolder();
        },
      },
      {
        id: "quick-capture",
        label: "Quick Capture from Clipboard",
        hint: "Create snippet from clipboard",
        shortcut: "Alt Shift S",
        icon: Zap,
        run: () => {
          setCommandPaletteOpen(false);
          setQuickCaptureOpen(true);
        },
      },
      {
        id: "toggle-theme",
        label: theme === "dark" ? "Switch to Light Mode" : "Switch to Dark Mode",
        icon: theme === "dark" ? Sun : Moon,
        run: () => {
          toggleTheme();
          setCommandPaletteOpen(false);
        },
      },
      {
        id: "toggle-sidebar",
        label: "Toggle Sidebar",
        shortcut: "Ctrl B",
        icon: PanelLeft,
        run: () => {
          toggleSidebar();
          setCommandPaletteOpen(false);
        },
      },
      {
        id: "toggle-notes",
        label: notesOpen ? "Hide Markdown Notes" : "Show Markdown Notes",
        shortcut: "Ctrl J",
        icon: FileText,
        run: () => {
          setNotesOpen(!notesOpen);
          setCommandPaletteOpen(false);
        },
      },
      {
        id: "toggle-workspace-width",
        label:
          editorWidthMode === "focused"
            ? "Switch Workspace to Full Width"
            : "Switch Workspace to Focused Width",
        hint: "Adjust main editor column width",
        icon: SlidersHorizontal,
        run: () => {
          setEditorWidthMode(editorWidthMode === "focused" ? "full" : "focused");
          setCommandPaletteOpen(false);
        },
      },
      {
        id: "reset-layout",
        label: "Reset Pane Proportions & Layout",
        icon: RotateCcw,
        run: () => {
          resetLayout();
          setCommandPaletteOpen(false);
        },
      },
      {
        id: "export-json",
        label: "Export Library Backup (JSON)",
        icon: Download,
        run: () => {
          setCommandPaletteOpen(false);
          void exportLibrary();
        },
      },
      {
        id: "import-json",
        label: "Import Library Backup (JSON)",
        icon: Upload,
        run: () => {
          setCommandPaletteOpen(false);
          void importLibrary();
        },
      },
      {
        id: "shortcuts",
        label: "Keyboard Shortcuts",
        shortcut: "?",
        icon: Keyboard,
        run: () => {
          setCommandPaletteOpen(false);
          setShortcutsModalOpen(true);
        },
      },
    ],
    [
      theme,
      notesOpen,
      editorWidthMode,
      setCommandPaletteOpen,
      createSnippet,
      createSecret,
      requestNewFolder,
      setQuickCaptureOpen,
      toggleTheme,
      toggleSidebar,
      setEditorWidthMode,
      resetLayout,
      setNotesOpen,
      exportLibrary,
      importLibrary,
      setShortcutsModalOpen,
    ],
  );

  useEffect(() => {
    if (!commandPaletteOpen) return;
    let cancelled = false;

    const run = async () => {
      const hits = await api.searchSnippets({
        query: query.trim() || undefined,
        view: "all",
        sortBy: "updated",
      });
      if (!cancelled) {
        setResults(hits.slice(0, 10));
        setActiveIndex(0);
      }
    };
    void run();

    return () => {
      cancelled = true;
    };
  }, [commandPaletteOpen, query]);

  useEffect(() => {
    if (commandPaletteOpen) {
      setQuery("");
      setActiveIndex(0);
      window.setTimeout(() => inputRef.current?.focus(), 16);
    }
  }, [commandPaletteOpen]);

  const filteredActions = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return actions;
    if (q.startsWith("#")) return [];
    return actions.filter(
      (a) =>
        a.label.toLowerCase().includes(q) ||
        (a.hint && a.hint.toLowerCase().includes(q)),
    );
  }, [actions, query]);

  const entries: PaletteEntry[] = useMemo(() => {
    const list: PaletteEntry[] = [];
    for (const snippet of results) {
      list.push({ kind: "snippet", snippet });
    }
    for (const action of filteredActions) {
      list.push({ kind: "action", action });
    }
    return list;
  }, [results, filteredActions]);

  const openSnippet = async (snippet: Snippet) => {
    setCommandPaletteOpen(false);
    await setView("all");
    selectSnippet(snippet.id);
  };

  const copySnippetDirect = async (snippet: Snippet) => {
    const code = snippet.fragments[0]?.code ?? "";
    await api.copyText(code);
    setCopiedId(snippet.id);
    pushToast(`Copied "${snippet.title}"`, "success");
    window.setTimeout(() => {
      setCopiedId(null);
      setCommandPaletteOpen(false);
    }, 280);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Escape") {
      e.preventDefault();
      setCommandPaletteOpen(false);
      return;
    }
    if (e.key === "ArrowDown") {
      e.preventDefault();
      if (entries.length > 0) {
        setActiveIndex((i) => (i + 1) % entries.length);
      }
      return;
    }
    if (e.key === "ArrowUp") {
      e.preventDefault();
      if (entries.length > 0) {
        setActiveIndex((i) => (i - 1 + entries.length) % entries.length);
      }
      return;
    }
    if (e.key === "Enter" && entries[activeIndex]) {
      e.preventDefault();
      const entry = entries[activeIndex];
      if (entry.kind === "action") {
        entry.action.run();
      } else if (e.ctrlKey || e.metaKey || e.shiftKey) {
        void copySnippetDirect(entry.snippet);
      } else {
        void openSnippet(entry.snippet);
      }
    }
  };

  return (
    <AnimatedModal
      open={commandPaletteOpen}
      onClose={() => setCommandPaletteOpen(false)}
      ariaLabel="Command Palette"
      maxWidthClass="max-w-[580px] max-h-[68vh]"
      onKeyDown={handleKeyDown}
    >
      {/* Search Input */}
      <div className="h-12 px-4 flex items-center gap-2.5 border-b border-[var(--border-hairline)]">
        <Search size={15.5} strokeWidth={1.5} className="text-[var(--text-muted)] shrink-0" />
        <input
          ref={inputRef}
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search snippets, #tags, or run a command..."
          className="flex-1 bg-transparent text-[13.5px] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] outline-none"
        />
        <span className="kbd-cap">Esc</span>
      </div>

      {/* Results */}
      <div className="flex-1 overflow-y-auto p-2 space-y-2">
        {results.length > 0 && (
          <div>
            <div className="px-2.5 py-1 text-[10.5px] font-medium uppercase tracking-[0.06em] text-[var(--text-muted)]">
              Snippets
            </div>
            <div className="space-y-0.5">
              {results.map((snippet, idx) => {
                const isActive = idx === activeIndex;
                const primary = snippet.fragments[0];
                const lang = getLanguageDef(primary?.language ?? "plaintext");
                return (
                  <div
                    key={snippet.id}
                    onMouseEnter={() => setActiveIndex(idx)}
                    onClick={() => void openSnippet(snippet)}
                    className={`pressable group flex items-center justify-between gap-3 px-2.5 py-2 rounded-lg cursor-pointer ${
                      isActive
                        ? "bg-[var(--bg-active)] text-[var(--text-primary)]"
                        : "text-[var(--text-secondary)] hover:bg-[var(--bg-hover)]"
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0 flex-1">
                      {snippet.itemType === "secret" ? (
                        <KeyRound
                          size={14.5}
                          strokeWidth={1.5}
                          className="text-[var(--warning)] shrink-0"
                        />
                      ) : (
                        <FileCode2
                          size={14.5}
                          strokeWidth={1.5}
                          className={
                            isActive
                              ? "text-[var(--accent)] shrink-0"
                              : "text-[var(--text-muted)] shrink-0"
                          }
                        />
                      )}
                      <div className="min-w-0 flex-1">
                        <div className="text-[13px] font-medium text-[var(--text-primary)] truncate">
                          {snippet.title}
                        </div>
                        <div className="flex items-center gap-2 text-[11px] text-[var(--text-muted)] truncate">
                          <span className="inline-flex items-center gap-1">
                            <span
                              className="w-1.5 h-1.5 rounded-full"
                              style={{ backgroundColor: lang.color }}
                            />
                            {primary?.label}
                          </span>
                          {snippet.tags.slice(0, 3).map((t) => (
                            <span key={t.id}>#{t.name}</span>
                          ))}
                        </div>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        void copySnippetDirect(snippet);
                      }}
                      title="Copy code (Ctrl+Enter)"
                      className="pressable inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] bg-[var(--bg-canvas)] border border-[var(--border-hairline)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--border-strong)] shrink-0"
                    >
                      {copiedId === snippet.id ? (
                        <>
                          <Check size={11.5} strokeWidth={2} className="text-[var(--success)]" />
                          <span>Copied</span>
                        </>
                      ) : (
                        <>
                          <Copy size={11.5} strokeWidth={1.5} />
                          <span>Copy</span>
                        </>
                      )}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {filteredActions.length > 0 && (
          <div>
            <div className="px-2.5 py-1 text-[10.5px] font-medium uppercase tracking-[0.06em] text-[var(--text-muted)]">
              Actions
            </div>
            <div className="space-y-0.5">
              {filteredActions.map((action, offset) => {
                const idx = results.length + offset;
                const isActive = idx === activeIndex;
                const Icon = action.icon;
                return (
                  <div
                    key={action.id}
                    onMouseEnter={() => setActiveIndex(idx)}
                    onClick={() => action.run()}
                    className={`pressable flex items-center justify-between gap-3 px-2.5 py-2 rounded-lg cursor-pointer ${
                      isActive
                        ? "bg-[var(--bg-active)] text-[var(--text-primary)]"
                        : "text-[var(--text-secondary)] hover:bg-[var(--bg-hover)]"
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <Icon
                        size={14}
                        strokeWidth={1.5}
                        className={
                          isActive
                            ? "text-[var(--accent)] shrink-0"
                            : "text-[var(--text-muted)] shrink-0"
                        }
                      />
                      <span className="text-[13px] text-[var(--text-primary)] truncate">
                        {action.label}
                      </span>
                      {action.hint && (
                        <span className="text-[11.5px] text-[var(--text-muted)] truncate hidden sm:inline">
                          {action.hint}
                        </span>
                      )}
                    </div>
                    {action.shortcut && <span className="kbd-cap">{action.shortcut}</span>}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {entries.length === 0 && (
          <div className="py-10 text-center text-[12.5px] text-[var(--text-muted)]">
            No snippets or actions match &ldquo;{query}&rdquo;
          </div>
        )}
      </div>

      {/* Footer Hints */}
      <div className="px-4 py-2 border-t border-[var(--border-hairline)] flex items-center justify-between text-[11px] text-[var(--text-muted)]">
        <div className="flex items-center gap-3">
          <span className="inline-flex items-center gap-1">
            <CornerDownLeft size={11} strokeWidth={1.5} /> Open
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="kbd-cap">Ctrl ↵</span> Copy code
          </span>
        </div>
        <span>Prefix with # to filter tags</span>
      </div>
    </AnimatedModal>
  );
}
