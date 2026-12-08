import { useEffect, useMemo, useState } from "react";
import {
  ArrowUpDown,
  Check,
  Copy,
  CopyPlus,
  Filter,
  KeyRound,
  PanelLeftOpen,
  RotateCcw,
  Search,
  Star,
  Trash2,
  X,
} from "lucide-react";
import { useSnippetStore } from "../store/useSnippetStore";
import { formatRelativeTime } from "../lib/format";
import { getLanguageDef } from "../lib/languages";
import { api } from "../lib/ipc";
import type { SortBy } from "../types/snippet";

export function SnippetList() {
  const {
    snippets,
    folders,
    tags,
    activeView,
    activeFolderId,
    activeTagId,
    activeLanguage,
    sortBy,
    searchQuery,
    selectedSnippetId,
    sidebarCollapsed,
    setSearchQuery,
    setSortBy,
    setLanguageFilter,
    selectSnippet,
    updateSnippet,
    duplicateSnippet,
    softDeleteSnippet,
    restoreSnippet,
    permanentlyDeleteSnippet,
    emptyTrash,
    toggleSidebar,
    setCommandPaletteOpen,
    pushToast,
  } = useSnippetStore();

  const [localSearch, setLocalSearch] = useState(searchQuery);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  useEffect(() => {
    setLocalSearch(searchQuery);
  }, [searchQuery]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      if (localSearch !== searchQuery) {
        void setSearchQuery(localSearch);
      }
    }, 120);
    return () => window.clearTimeout(timer);
  }, [localSearch, searchQuery, setSearchQuery]);

  const headerTitle = useMemo(() => {
    if (activeFolderId) {
      return folders.find((f) => f.id === activeFolderId)?.name ?? "Folder";
    }
    if (activeTagId) {
      const tag = tags.find((t) => t.id === activeTagId);
      return tag ? `#${tag.name}` : "Tag";
    }
    switch (activeView) {
      case "favorites":
        return "Favorites";
      case "secrets":
        return "Secrets";
      case "uncategorized":
        return "Uncategorized";
      case "trash":
        return "Trash";
      default:
        return "All Snippets";
    }
  }, [activeView, activeFolderId, activeTagId, folders, tags]);

  const availableLanguages = useMemo(() => {
    const langs = new Set<string>();
    for (const s of snippets) {
      for (const f of s.fragments) {
        langs.add(f.language);
      }
    }
    if (activeLanguage !== "all") langs.add(activeLanguage);
    return Array.from(langs).sort();
  }, [snippets, activeLanguage]);

  const handleQuickCopy = async (e: React.MouseEvent, snippetId: string, code: string) => {
    e.stopPropagation();
    await api.copyText(code);
    setCopiedId(snippetId);
    pushToast("Copied primary fragment", "success");
    window.setTimeout(() => setCopiedId((prev) => (prev === snippetId ? null : prev)), 1500);
  };

  return (
    <section
      className="w-[292px] shrink-0 h-full flex flex-col bg-[var(--bg-list)] border-r border-[var(--border-hairline)]"
      aria-label="Snippet list"
    >
      {/* Top Search Bar */}
      <div className="h-12 px-2.5 flex items-center gap-1.5 border-b border-[var(--border-hairline)]">
        {sidebarCollapsed && (
          <button
            type="button"
            onClick={toggleSidebar}
            title="Expand sidebar (Ctrl+B)"
            className="pressable w-7 h-7 rounded-md flex items-center justify-center text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] shrink-0"
          >
            <PanelLeftOpen size={14} strokeWidth={1.5} />
          </button>
        )}

        <div className="flex-1 flex items-center gap-1.5 h-8 px-2.5 rounded-lg bg-[var(--bg-input)] border border-transparent focus-within:border-[var(--accent)] ui-transition">
          <Search size={13.5} strokeWidth={1.5} className="text-[var(--text-muted)] shrink-0" />
          <input
            type="text"
            value={localSearch}
            onChange={(e) => setLocalSearch(e.target.value)}
            placeholder="Search or #tag..."
            className="flex-1 min-w-0 bg-transparent text-[12.5px] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] outline-none"
          />
          {localSearch ? (
            <button
              type="button"
              onClick={() => {
                setLocalSearch("");
                void setSearchQuery("");
              }}
              className="pressable text-[var(--text-muted)] hover:text-[var(--text-primary)]"
              aria-label="Clear search"
            >
              <X size={12.5} strokeWidth={1.5} />
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setCommandPaletteOpen(true)}
              title="Open Command Palette (Ctrl+K)"
              className="pressable kbd-cap hover:text-[var(--text-primary)] shrink-0 cursor-pointer"
            >
              Ctrl K
            </button>
          )}
        </div>
      </div>

      {/* Subheader: View Name + Quiet Controls */}
      <div className="px-3 py-2 flex items-center justify-between gap-2 border-b border-[var(--border-hairline)]">
        <div className="flex items-center gap-1.5 min-w-0">
          <span className="font-medium text-[12px] text-[var(--text-primary)] truncate tracking-[-0.01em]">
            {headerTitle}
          </span>
          {snippets.length > 0 && (
            <span className="text-[11px] tabular-nums text-[var(--text-muted)]">
              {snippets.length}
            </span>
          )}
        </div>

        <div className="flex items-center gap-1 shrink-0">
          {activeView === "trash" && snippets.length > 0 ? (
            <button
              type="button"
              onClick={() => void emptyTrash()}
              className="pressable text-[11px] font-medium px-2 py-0.5 rounded bg-[var(--danger-soft)] text-[var(--danger)] hover:opacity-90"
            >
              Empty Trash
            </button>
          ) : snippets.length > 0 ? (
            <>
              {availableLanguages.length > 1 && (
                <label className="relative flex items-center" title="Filter by language">
                  <Filter size={11} strokeWidth={1.5} className="text-[var(--text-muted)] absolute left-1.5 pointer-events-none" />
                  <select
                    value={activeLanguage}
                    onChange={(e) => void setLanguageFilter(e.target.value)}
                    className="appearance-none bg-transparent hover:bg-[var(--bg-hover)] text-[11px] text-[var(--text-secondary)] pl-5 pr-2 py-0.5 rounded cursor-pointer outline-none ui-transition max-w-[82px] truncate"
                  >
                    <option value="all" className="bg-[var(--bg-elevated)]">All</option>
                    {availableLanguages.map((lang) => (
                      <option key={lang} value={lang} className="bg-[var(--bg-elevated)]">
                        {getLanguageDef(lang).label}
                      </option>
                    ))}
                  </select>
                </label>
              )}

              <label className="relative flex items-center" title="Sort snippets">
                <ArrowUpDown size={11} strokeWidth={1.5} className="text-[var(--text-muted)] absolute left-1.5 pointer-events-none" />
                <select
                  value={sortBy}
                  onChange={(e) => void setSortBy(e.target.value as SortBy)}
                  className="appearance-none bg-transparent hover:bg-[var(--bg-hover)] text-[11px] text-[var(--text-secondary)] pl-5 pr-1.5 py-0.5 rounded cursor-pointer outline-none ui-transition"
                >
                  <option value="updated" className="bg-[var(--bg-elevated)]">Updated</option>
                  <option value="created" className="bg-[var(--bg-elevated)]">Created</option>
                  <option value="title" className="bg-[var(--bg-elevated)]">Title A–Z</option>
                  <option value="oldest" className="bg-[var(--bg-elevated)]">Oldest</option>
                </select>
              </label>
            </>
          ) : null}
        </div>
      </div>

      {/* Snippet Cards */}
      <div className="flex-1 overflow-y-auto p-2 space-y-1">
        {snippets.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-center px-6">
            <p className="text-[12.5px] font-medium text-[var(--text-secondary)]">
              {searchQuery
                ? "No matches"
                : activeView === "trash"
                  ? "Trash is empty"
                  : "No snippets yet"}
            </p>
            <p className="text-[11.5px] text-[var(--text-muted)] mt-1 leading-relaxed">
              {searchQuery
                ? "Try another term or clear your #tag filter."
                : activeView === "trash"
                  ? "Deleted snippets rest here before removal."
                  : "Press Ctrl+N or use the start screen."}
            </p>
          </div>
        ) : (
          snippets.map((snippet) => {
            const isSelected = snippet.id === selectedSnippetId;
            const isSecret = snippet.itemType === "secret";
            const primaryFrag = snippet.fragments[0];
            const langDef = getLanguageDef(primaryFrag?.language ?? "plaintext");
            const visibleTags = snippet.tags.slice(0, 2);
            const extraTags = snippet.tags.length - visibleTags.length;

            return (
              <div
                key={snippet.id}
                role="button"
                tabIndex={0}
                onClick={() => selectSnippet(snippet.id)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    selectSnippet(snippet.id);
                  }
                }}
                className={`pressable group relative rounded-lg px-3 py-2.5 cursor-pointer border ${
                  isSelected
                    ? "bg-[var(--bg-active)] border-[var(--border-hairline)]"
                    : "bg-transparent border-transparent hover:bg-[var(--bg-hover)]"
                }`}
              >
                {isSelected && (
                  <span className="absolute left-0 top-2.5 bottom-2.5 w-[2.5px] rounded-r-full bg-[var(--accent)]" />
                )}

                {/* Title row */}
                <div className="flex items-start justify-between gap-2 mb-1.5">
                  <div className="flex items-center gap-1.5 min-w-0">
                    {isSecret && (
                      <KeyRound
                        size={12}
                        strokeWidth={1.6}
                        className="text-[var(--warning)] shrink-0"
                      />
                    )}
                    <h3 className="text-[13px] font-medium text-[var(--text-primary)] tracking-[-0.01em] leading-snug line-clamp-1">
                      {snippet.title || (isSecret ? "Untitled Secret" : "Untitled Snippet")}
                    </h3>
                  </div>
                  <div className="flex items-center gap-0.5 shrink-0">
                    {snippet.isFavorite && (
                      <Star
                        size={11.5}
                        strokeWidth={1.5}
                        className="text-[var(--warning)] fill-[var(--warning)] group-hover:hidden"
                      />
                    )}
                    {/* Hover quick actions */}
                    <div className="hidden group-hover:flex items-center gap-0.5">
                      {!snippet.isDeleted ? (
                        <>
                          <button
                            type="button"
                            title="Copy code"
                            onClick={(e) =>
                              void handleQuickCopy(e, snippet.id, primaryFrag?.code ?? "")
                            }
                            className="p-1 rounded hover:bg-[var(--bg-canvas)] text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                          >
                            {copiedId === snippet.id ? (
                              <Check size={12} strokeWidth={1.8} className="text-[var(--success)]" />
                            ) : (
                              <Copy size={12} strokeWidth={1.5} />
                            )}
                          </button>
                          <button
                            type="button"
                            title={snippet.isFavorite ? "Unfavorite" : "Favorite"}
                            onClick={(e) => {
                              e.stopPropagation();
                              void updateSnippet({
                                id: snippet.id,
                                isFavorite: !snippet.isFavorite,
                              });
                            }}
                            className="p-1 rounded hover:bg-[var(--bg-canvas)] text-[var(--text-muted)] hover:text-[var(--warning)]"
                          >
                            <Star
                              size={12}
                              strokeWidth={1.5}
                              className={
                                snippet.isFavorite
                                  ? "text-[var(--warning)] fill-[var(--warning)]"
                                  : ""
                              }
                            />
                          </button>
                          <button
                            type="button"
                            title="Duplicate"
                            onClick={(e) => {
                              e.stopPropagation();
                              void duplicateSnippet(snippet.id);
                            }}
                            className="p-1 rounded hover:bg-[var(--bg-canvas)] text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                          >
                            <CopyPlus size={12} strokeWidth={1.5} />
                          </button>
                          <button
                            type="button"
                            title="Move to Trash"
                            onClick={(e) => {
                              e.stopPropagation();
                              void softDeleteSnippet(snippet.id);
                            }}
                            className="p-1 rounded hover:bg-[var(--danger-soft)] text-[var(--text-muted)] hover:text-[var(--danger)]"
                          >
                            <Trash2 size={12} strokeWidth={1.5} />
                          </button>
                        </>
                      ) : (
                        <>
                          <button
                            type="button"
                            title="Restore snippet"
                            onClick={(e) => {
                              e.stopPropagation();
                              void restoreSnippet(snippet.id);
                            }}
                            className="p-1 rounded hover:bg-[var(--bg-canvas)] text-[var(--text-muted)] hover:text-[var(--success)]"
                          >
                            <RotateCcw size={12} strokeWidth={1.5} />
                          </button>
                          <button
                            type="button"
                            title="Delete permanently"
                            onClick={(e) => {
                              e.stopPropagation();
                              void permanentlyDeleteSnippet(snippet.id);
                            }}
                            className="p-1 rounded hover:bg-[var(--danger-soft)] text-[var(--text-muted)] hover:text-[var(--danger)]"
                          >
                            <Trash2 size={12} strokeWidth={1.5} />
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                </div>

                {/* Metadata row */}
                <div className="flex items-center justify-between gap-2 text-[11px]">
                  <div className="flex items-center gap-1.5 min-w-0">
                    {isSecret ? (
                      <span className="inline-flex items-center gap-1 text-[10.5px] font-medium text-[var(--warning)]">
                        SECRET
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-[10.5px] font-medium text-[var(--text-secondary)]">
                        <span
                          className="w-1.5 h-1.5 rounded-full shrink-0"
                          style={{ backgroundColor: langDef.color }}
                        />
                        {langDef.shortLabel}
                      </span>
                    )}
                    {snippet.fragments.length > 1 && (
                      <span className="text-[10.5px] text-[var(--text-muted)] tabular-nums">
                        · {snippet.fragments.length} files
                      </span>
                    )}
                  </div>
                  <span className="text-[10.5px] text-[var(--text-muted)] shrink-0 tabular-nums">
                    {formatRelativeTime(snippet.updatedAt)}
                  </span>
                </div>

                {/* Tag pills */}
                {visibleTags.length > 0 && (
                  <div className="mt-2 flex items-center gap-1 flex-wrap">
                    {visibleTags.map((tag) => (
                      <span
                        key={tag.id}
                        className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full text-[10.5px] text-[var(--text-secondary)] bg-[var(--bg-canvas)] border border-[var(--border-hairline)] max-w-[110px] truncate"
                      >
                        <span
                          className="w-1.5 h-1.5 rounded-full shrink-0"
                          style={{ backgroundColor: tag.color }}
                        />
                        <span className="truncate">{tag.name}</span>
                      </span>
                    ))}
                    {extraTags > 0 && (
                      <span className="text-[10px] text-[var(--text-muted)] pl-0.5">
                        +{extraTags}
                      </span>
                    )}
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </section>
  );
}
