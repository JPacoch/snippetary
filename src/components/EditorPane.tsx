import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Check,
  Code2,
  Copy,
  CopyPlus,
  Download,
  Eye,
  EyeOff,
  FileText,
  Folder as FolderIcon,
  KeyRound,
  MoreHorizontal,
  Plus,
  RotateCcw,
  Star,
  Trash2,
  X,
} from "lucide-react";
import { useSnippetStore } from "../store/useSnippetStore";
import {
  LANGUAGES,
  detectLanguageFromFilename,
  getDefaultFilenameForLanguage,
  getLanguageDef,
  replaceFilenameExtension,
} from "../lib/languages";
import { sanitizeFilename, snippetToMarkdown } from "../lib/format";
import { api } from "../lib/ipc";
import { CodeEditor } from "./CodeEditor";
import { TagInput } from "./TagInput";
import { NotesDrawer } from "./NotesDrawer";
import { WelcomeScreen } from "./WelcomeScreen";
import { CustomSelect, type SelectOption } from "./CustomSelect";
import { LayoutPopover } from "./LayoutPopover";
import { ResizeHandle } from "./ResizeHandle";
import { DEFAULT_LAYOUT } from "../store/useSnippetStore";
import type { Fragment } from "../types/snippet";

const LANGUAGE_OPTIONS: SelectOption[] = LANGUAGES.map((l) => ({
  value: l.id,
  label: l.label,
  color: l.color,
  badge: l.shortLabel,
}));

interface DraftState {
  snippetId: string;
  title: string;
  folderId: string | null;
  notes: string;
  fragments: Fragment[];
  tagNames: string[];
}

export function EditorPane() {
  const {
    snippets,
    folders,
    tags: allTags,
    selectedSnippetId,
    activeFragmentId,
    saveState,
    notesOpen,
    notesMode,
    notesLayout,
    notesBottomHeight,
    notesSideWidth,
    editorWidthMode,
    editorMaxWidth,
    editorFontSize,
    theme,
    setActiveFragmentId,
    updateSnippet,
    duplicateSnippet,
    softDeleteSnippet,
    restoreSnippet,
    permanentlyDeleteSnippet,
    setNotesOpen,
    setNotesMode,
    setNotesLayout,
    setNotesBottomHeight,
    setNotesSideWidth,
    pushToast,
  } = useSnippetStore();

  const selectedSnippet = useMemo(
    () => snippets.find((s) => s.id === selectedSnippetId) ?? null,
    [snippets, selectedSnippetId],
  );

  const [draft, setDraft] = useState<DraftState | null>(null);
  const [renamingTabId, setRenamingTabId] = useState<string | null>(null);
  const [tabRenameValue, setTabRenameValue] = useState("");
  const [copied, setCopied] = useState(false);
  const [actionsMenuOpen, setActionsMenuOpen] = useState(false);
  const [secretRevealed, setSecretRevealed] = useState(false);

  const actionsMenuRef = useRef<HTMLDivElement | null>(null);
  const saveTimerRef = useRef<number | null>(null);
  const pendingDraftRef = useRef<DraftState | null>(null);

  const flushPendingSave = useCallback(() => {
    if (saveTimerRef.current !== null) {
      window.clearTimeout(saveTimerRef.current);
      saveTimerRef.current = null;
    }
    const pending = pendingDraftRef.current;
    if (pending) {
      pendingDraftRef.current = null;
      void updateSnippet({
        id: pending.snippetId,
        title: pending.title,
        folderId: pending.folderId,
        notes: pending.notes,
        fragments: pending.fragments.map((f, idx) => ({
          id: f.id,
          label: f.label,
          language: f.language,
          code: f.code,
          sortOrder: idx,
        })),
        tagNames: pending.tagNames,
      });
    }
  }, [updateSnippet]);

  useEffect(() => {
    flushPendingSave();
    if (!selectedSnippet) {
      setDraft(null);
      return;
    }
    setDraft({
      snippetId: selectedSnippet.id,
      title: selectedSnippet.title,
      folderId: selectedSnippet.folderId,
      notes: selectedSnippet.notes,
      fragments: selectedSnippet.fragments,
      tagNames: selectedSnippet.tags.map((t) => t.name),
    });
    setRenamingTabId(null);
    setActionsMenuOpen(false);
    // Automatically reveal empty newly created secrets so user can type right away; mask non-empty secrets
    const firstCode = selectedSnippet.fragments[0]?.code ?? "";
    setSecretRevealed(selectedSnippet.itemType === "secret" && firstCode.trim().length === 0);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedSnippet?.id]);

  useEffect(() => () => flushPendingSave(), [flushPendingSave]);

  useEffect(() => {
    if (!actionsMenuOpen) return;
    const onPointerDown = (e: MouseEvent) => {
      if (actionsMenuRef.current && !actionsMenuRef.current.contains(e.target as Node)) {
        setActionsMenuOpen(false);
      }
    };
    window.addEventListener("mousedown", onPointerDown);
    return () => window.removeEventListener("mousedown", onPointerDown);
  }, [actionsMenuOpen]);

  const scheduleAutoSave = useCallback(
    (next: DraftState, immediate = false) => {
      setDraft(next);
      pendingDraftRef.current = next;

      if (saveTimerRef.current !== null) {
        window.clearTimeout(saveTimerRef.current);
        saveTimerRef.current = null;
      }

      if (immediate) {
        flushPendingSave();
        return;
      }

      saveTimerRef.current = window.setTimeout(() => {
        flushPendingSave();
      }, 300);
    },
    [flushPendingSave],
  );

  const activeFragment = useMemo(() => {
    if (!draft || draft.fragments.length === 0) return null;
    return (
      draft.fragments.find((f) => f.id === activeFragmentId) ?? draft.fragments[0]
    );
  }, [draft, activeFragmentId]);

  const handleCopyActiveFragment = useCallback(async () => {
    if (!activeFragment) return;
    await api.copyText(activeFragment.code);
    setCopied(true);
    pushToast(`Copied ${activeFragment.label}`, "success");
    window.setTimeout(() => setCopied(false), 1600);
  }, [activeFragment, pushToast]);

  useEffect(() => {
    const onCopyEvent = () => {
      void handleCopyActiveFragment();
    };
    window.addEventListener("snippetary:copy-active", onCopyEvent);
    return () => window.removeEventListener("snippetary:copy-active", onCopyEvent);
  }, [handleCopyActiveFragment]);

  if (!selectedSnippet || !draft || !activeFragment) {
    return <WelcomeScreen />;
  }

  const isDeleted = selectedSnippet.isDeleted;
  const isSecret = selectedSnippet.itemType === "secret";
  const isMasked = isSecret && !secretRevealed;

  const updateActiveFragment = (patch: Partial<Fragment>, immediate = false) => {
    const nextFrags = draft.fragments.map((f) =>
      f.id === activeFragment.id ? { ...f, ...patch } : f,
    );
    scheduleAutoSave({ ...draft, fragments: nextFrags }, immediate);
  };

  const handleLanguageChange = (nextLang: string) => {
    const nextLabel = replaceFilenameExtension(activeFragment.label, nextLang);
    updateActiveFragment({ language: nextLang, label: nextLabel }, true);
    if (renamingTabId === activeFragment.id) {
      setTabRenameValue(nextLabel);
    }
  };

  const handleAddFragment = () => {
    const newId =
      typeof crypto !== "undefined" && "randomUUID" in crypto
        ? crypto.randomUUID()
        : `frag-${Date.now()}`;
    const idx = draft.fragments.length + 1;
    const baseLang = activeFragment.language || "typescript";
    const defaultLabel = getDefaultFilenameForLanguage(baseLang, `file-${idx}`);
    const newFrag: Fragment = {
      id: newId,
      snippetId: draft.snippetId,
      label: defaultLabel,
      language: baseLang,
      code: "",
      sortOrder: draft.fragments.length,
    };
    const next = { ...draft, fragments: [...draft.fragments, newFrag] };
    scheduleAutoSave(next, true);
    setActiveFragmentId(newId);
    setRenamingTabId(newId);
    setTabRenameValue(newFrag.label);
  };

  const handleRemoveFragment = (fragId: string) => {
    if (draft.fragments.length <= 1) return;
    const nextFrags = draft.fragments.filter((f) => f.id !== fragId);
    scheduleAutoSave({ ...draft, fragments: nextFrags }, true);
    if (activeFragment.id === fragId) {
      setActiveFragmentId(nextFrags[0].id);
    }
  };

  const commitTabRename = (fragId: string) => {
    const clean = tabRenameValue.trim();
    if (clean) {
      const detectedLang = detectLanguageFromFilename(clean);
      const nextFrags = draft.fragments.map((f) =>
        f.id === fragId
          ? { ...f, label: clean, language: detectedLang ?? f.language }
          : f,
      );
      scheduleAutoSave({ ...draft, fragments: nextFrags }, true);
    }
    setRenamingTabId(null);
  };

  const handleExportMarkdown = async () => {
    const md = snippetToMarkdown({
      ...selectedSnippet,
      title: draft.title,
      notes: draft.notes,
      fragments: draft.fragments,
    });
    const saved = await api.saveTextFile(
      `${sanitizeFilename(draft.title)}.md`,
      md,
      "Markdown",
      ["md"],
    );
    if (saved) pushToast("Exported snippet as Markdown", "success");
  };

  const activeLangDef = getLanguageDef(activeFragment.language);
  const lineCount = activeFragment.code ? activeFragment.code.split("\n").length : 1;
  const folderOptions: SelectOption[] = [
    { value: "", label: "Uncategorized" },
    ...folders.map((f) => ({ value: f.id, label: f.name })),
  ];
  const isFocusedWidth = editorWidthMode === "focused";

  return (
    <main
      key={draft.snippetId}
      className="anim-content-in flex-1 min-w-0 h-full flex flex-col bg-[var(--bg-canvas)]"
    >
      <div
        style={isFocusedWidth ? { maxWidth: `${editorMaxWidth}px` } : undefined}
        className={`w-full h-full flex flex-col min-w-0 ${
          isFocusedWidth
            ? "mx-auto border-x border-[var(--border-hairline)] shadow-xs"
            : ""
        }`}
      >
      {/* Deleted banner */}
      {isDeleted && (
        <div className="px-5 py-2 bg-[var(--danger-soft)] border-b border-[var(--border-hairline)] flex items-center justify-between">
          <span className="text-[12px] text-[var(--danger)] font-medium">
            In Trash. Restore this item to resume editing.
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => void restoreSnippet(selectedSnippet.id)}
              className="pressable inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-[var(--bg-elevated)] border border-[var(--border-hairline)] text-[11.5px] font-medium text-[var(--text-primary)] hover:bg-[var(--bg-hover)]"
            >
              <RotateCcw size={12} strokeWidth={1.5} />
              Restore
            </button>
            <button
              type="button"
              onClick={() => void permanentlyDeleteSnippet(selectedSnippet.id)}
              className="pressable inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-[var(--danger)] text-white text-[11.5px] font-medium hover:opacity-90"
            >
              <Trash2 size={12} strokeWidth={1.5} />
              Delete Forever
            </button>
          </div>
        </div>
      )}

      {/* Calm, Decluttered Header */}
      <header className="px-5 pt-4 pb-3 border-b border-[var(--border-hairline)] space-y-2.5 shrink-0">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 flex-1 min-w-0">
            {isSecret && (
              <span
                title="Secret (masked by default, value excluded from FTS5 search)"
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[var(--warning)]/12 border border-[var(--warning)]/25 text-[10.5px] font-medium text-[var(--warning)] shrink-0"
              >
                <KeyRound size={11} strokeWidth={1.7} />
                Secret
              </span>
            )}
            <input
              type="text"
              value={draft.title}
              readOnly={isDeleted}
              onChange={(e) =>
                scheduleAutoSave({ ...draft, title: e.target.value })
              }
              placeholder={isSecret ? "Untitled Secret" : "Untitled Snippet"}
              className="flex-1 min-w-0 bg-transparent text-[17px] font-semibold tracking-[-0.025em] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] outline-none"
            />
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <span className="text-[11px] text-[var(--text-muted)] mr-1 min-w-[44px] text-right">
              {saveState === "saving"
                ? "Saving..."
                : saveState === "saved"
                  ? "Saved"
                  : saveState === "error"
                    ? "Error"
                    : ""}
            </span>

            {/* Folder Selector Pill (Custom Dropdown) */}
            <CustomSelect
              value={draft.folderId ?? ""}
              options={folderOptions}
              onChange={(val) =>
                scheduleAutoSave({ ...draft, folderId: val || null }, true)
              }
              ariaLabel="Move snippet to folder"
              leadingIcon={<FolderIcon size={12} strokeWidth={1.5} />}
              disabled={isDeleted}
              searchable={folderOptions.length > 6}
              searchPlaceholder="Find folder..."
              align="right"
              size="sm"
              triggerClassName="bg-[var(--bg-sidebar)] border-[var(--border-hairline)] hover:border-[var(--border-strong)] text-[var(--text-secondary)] max-w-[144px]"
              menuClassName="w-[196px]"
              title="Move to folder"
            />

            {/* Workspace & Pane Layout Control */}
            <LayoutPopover />

            {/* Favorite toggle */}
            <button
              type="button"
              disabled={isDeleted}
              onClick={() =>
                void updateSnippet({
                  id: selectedSnippet.id,
                  isFavorite: !selectedSnippet.isFavorite,
                })
              }
              title={selectedSnippet.isFavorite ? "Remove from Favorites" : "Add to Favorites"}
              className="pressable w-7 h-7 rounded-md flex items-center justify-center text-[var(--text-muted)] hover:text-[var(--warning)] hover:bg-[var(--bg-hover)]"
            >
              <Star
                size={14}
                strokeWidth={1.5}
                className={
                  selectedSnippet.isFavorite
                    ? "text-[var(--warning)] fill-[var(--warning)]"
                    : ""
                }
              />
            </button>

            {/* Clean Overflow Menu (Duplicate / Export / Trash) */}
            <div className="relative" ref={actionsMenuRef}>
              <button
                type="button"
                onClick={() => setActionsMenuOpen((o) => !o)}
                title="More actions"
                className="pressable w-7 h-7 rounded-md flex items-center justify-center text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)]"
              >
                <MoreHorizontal size={15} strokeWidth={1.5} />
              </button>

              {actionsMenuOpen && (
                <div className="anim-popover-in absolute right-0 top-full mt-1.5 w-48 rounded-lg menu-surface py-1 z-30">
                  {!isDeleted && (
                    <button
                      type="button"
                      onClick={() => {
                        setActionsMenuOpen(false);
                        const nextType = isSecret ? "snippet" : "secret";
                        setSecretRevealed(nextType === "snippet");
                        void updateSnippet({
                          id: selectedSnippet.id,
                          itemType: nextType,
                        });
                        pushToast(
                          nextType === "secret"
                            ? "Marked as Secret (masked by default)"
                            : "Converted to standard Snippet",
                        );
                      }}
                      className="pressable w-full flex items-center gap-2 px-3 py-1.5 text-[12px] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)]"
                    >
                      {isSecret ? (
                        <>
                          <Code2 size={13} strokeWidth={1.5} />
                          Convert to Snippet
                        </>
                      ) : (
                        <>
                          <KeyRound size={13} strokeWidth={1.5} />
                          Mark as Secret
                        </>
                      )}
                    </button>
                  )}
                  {!isDeleted && (
                    <button
                      type="button"
                      onClick={() => {
                        setActionsMenuOpen(false);
                        void duplicateSnippet(selectedSnippet.id);
                      }}
                      className="pressable w-full flex items-center gap-2 px-3 py-1.5 text-[12px] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)]"
                    >
                      <CopyPlus size={13} strokeWidth={1.5} />
                      Duplicate
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      setActionsMenuOpen(false);
                      void handleExportMarkdown();
                    }}
                    className="pressable w-full flex items-center gap-2 px-3 py-1.5 text-[12px] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)]"
                  >
                    <Download size={13} strokeWidth={1.5} />
                    Export Markdown
                  </button>
                  {!isDeleted && (
                    <>
                      <div className="my-1 border-t border-[var(--border-hairline)]" />
                      <button
                        type="button"
                        onClick={() => {
                          setActionsMenuOpen(false);
                          void softDeleteSnippet(selectedSnippet.id);
                        }}
                        className="pressable w-full flex items-center gap-2 px-3 py-1.5 text-[12px] text-[var(--danger)] hover:bg-[var(--danger-soft)]"
                      >
                        <Trash2 size={13} strokeWidth={1.5} />
                        Move to Trash
                      </button>
                    </>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Inline Tag Bar */}
        <TagInput
          tags={selectedSnippet.tags}
          allTags={allTags}
          disabled={isDeleted}
          onChange={(tagNames) =>
            scheduleAutoSave({ ...draft, tagNames }, true)
          }
        />
      </header>

      {/* Minimal Multi-Tab Fragment Bar + Language Selector + Copy */}
      <div className="h-10 px-3 flex items-center justify-between gap-2 bg-[var(--bg-sidebar)] border-b border-[var(--border-hairline)] shrink-0">
        <div className="flex items-center gap-1 overflow-x-auto min-w-0 flex-1 py-1">
          {draft.fragments.map((frag) => {
            const isActive = frag.id === activeFragment.id;
            const fragLang = getLanguageDef(frag.language);
            const isRenaming = renamingTabId === frag.id;

            return (
              <div
                key={frag.id}
                onClick={() => setActiveFragmentId(frag.id)}
                onDoubleClick={() => {
                  if (isDeleted) return;
                  setRenamingTabId(frag.id);
                  setTabRenameValue(frag.label);
                }}
                title="Double-click to rename tab"
                className={`pressable group flex items-center gap-1.5 h-7 px-2.5 rounded-md text-[12px] cursor-pointer shrink-0 border ${
                  isActive
                    ? "bg-[var(--bg-canvas)] text-[var(--text-primary)] border-[var(--border-strong)] font-medium shadow-2xs"
                    : "bg-transparent text-[var(--text-secondary)] border-transparent hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
                }`}
              >
                <span
                  className="w-1.5 h-1.5 rounded-full shrink-0"
                  style={{ backgroundColor: fragLang.color }}
                />

                {isRenaming ? (
                  <input
                    autoFocus
                    value={tabRenameValue}
                    onChange={(e) => setTabRenameValue(e.target.value)}
                    onBlur={() => commitTabRename(frag.id)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") commitTabRename(frag.id);
                      if (e.key === "Escape") setRenamingTabId(null);
                    }}
                    onClick={(e) => e.stopPropagation()}
                    className="w-24 bg-[var(--bg-input)] text-[var(--text-primary)] text-[12px] px-1 rounded border border-[var(--accent)] outline-none"
                  />
                ) : (
                  <span className="max-w-[140px] truncate">{frag.label}</span>
                )}

                {!isDeleted && draft.fragments.length > 1 && !isRenaming && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleRemoveFragment(frag.id);
                    }}
                    title="Remove fragment tab"
                    className="p-0.5 rounded opacity-0 group-hover:opacity-100 hover:bg-[var(--border-hairline)] text-[var(--text-muted)] hover:text-[var(--text-primary)] ui-transition"
                  >
                    <X size={11} strokeWidth={1.5} />
                  </button>
                )}
              </div>
            );
          })}

          {!isDeleted && (
            <button
              type="button"
              onClick={handleAddFragment}
              title="Add code fragment tab"
              className="pressable w-6 h-6 rounded-md flex items-center justify-center text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] shrink-0"
            >
              <Plus size={13.5} strokeWidth={1.5} />
            </button>
          )}
        </div>

        {/* Right Controls */}
        <div className="flex items-center gap-1.5 shrink-0">
          {isSecret && (
            <button
              type="button"
              onClick={() => setSecretRevealed((v) => !v)}
              title={secretRevealed ? "Hide secret value" : "Reveal secret value"}
              className="pressable inline-flex items-center gap-1.5 h-7 px-2.5 rounded-md text-[11.5px] bg-[var(--bg-canvas)] border border-[var(--border-hairline)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--border-strong)]"
            >
              {secretRevealed ? (
                <>
                  <EyeOff size={12.5} strokeWidth={1.5} />
                  <span>Hide</span>
                </>
              ) : (
                <>
                  <Eye size={12.5} strokeWidth={1.5} />
                  <span>Reveal</span>
                </>
              )}
            </button>
          )}

          <CustomSelect
            value={activeFragment.language}
            options={LANGUAGE_OPTIONS}
            onChange={handleLanguageChange}
            ariaLabel="Fragment syntax language"
            leadingDotColor={activeLangDef.color}
            disabled={isDeleted}
            searchable
            searchPlaceholder="Search language..."
            align="right"
            size="sm"
            triggerClassName="bg-[var(--bg-canvas)] border-[var(--border-hairline)] hover:border-[var(--border-strong)] text-[var(--text-primary)] min-w-[116px] max-w-[152px]"
            menuClassName="w-[216px]"
            title="Fragment syntax language"
          />

          <button
            type="button"
            onClick={() => setNotesOpen(!notesOpen)}
            title="Toggle Markdown Notes (Ctrl+J)"
            className={`pressable relative inline-flex items-center gap-1.5 h-7 px-2.5 rounded-md text-[11.5px] border ${
              notesOpen
                ? "bg-[var(--accent-soft)] border-[var(--accent)]/40 text-[var(--text-primary)] font-medium"
                : "bg-[var(--bg-canvas)] border-[var(--border-hairline)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--border-strong)]"
            }`}
          >
            <FileText size={12.5} strokeWidth={1.5} />
            <span>Notes</span>
            {draft.notes.trim() && !notesOpen && (
              <span className="w-1.5 h-1.5 rounded-full bg-[var(--accent)]" />
            )}
          </button>

          <button
            type="button"
            onClick={() => void handleCopyActiveFragment()}
            title="Copy active code fragment (Ctrl+Shift+C)"
            className={`pressable inline-flex items-center gap-1.5 h-7 px-2.5 rounded-md text-[11.5px] font-medium cursor-pointer ${
              copied
                ? "bg-[var(--success)] text-white"
                : "bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white"
            }`}
          >
            {copied ? (
              <>
                <Check size={13} strokeWidth={2} />
                <span>Copied</span>
              </>
            ) : (
              <>
                <Copy size={12.5} strokeWidth={1.6} />
                <span>Copy</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Main Workspace: CodeMirror 6 + Collapsible/Split Notes Drawer */}
      <div
        className={`flex-1 min-h-0 flex ${
          notesLayout === "side" ? "flex-row" : "flex-col"
        }`}
      >
        <div className="flex-1 min-w-0 min-h-0 relative">
          {isMasked ? (
            <div className="anim-content-in w-full h-full flex flex-col items-center justify-center px-8 text-center bg-[var(--bg-canvas)]">
              <div className="w-11 h-11 rounded-2xl bg-[var(--bg-sidebar)] border border-[var(--border-hairline)] flex items-center justify-center text-[var(--warning)] mb-4">
                <KeyRound size={20} strokeWidth={1.5} />
              </div>
              <div className="font-mono tracking-[0.25em] text-[15px] text-[var(--text-muted)] mb-2 select-none">
                ••••••••••••••
              </div>
              <p className="text-[12.5px] text-[var(--text-secondary)] max-w-xs mb-5">
                Secret value is hidden from view and excluded from full-text search.
              </p>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setSecretRevealed(true)}
                  className="pressable inline-flex items-center gap-1.5 h-8 px-3.5 rounded-lg bg-[var(--bg-sidebar)] border border-[var(--border-strong)] text-[12px] font-medium text-[var(--text-primary)] hover:bg-[var(--bg-hover)] cursor-pointer"
                >
                  <Eye size={13.5} strokeWidth={1.6} />
                  Reveal Secret
                </button>
                <button
                  type="button"
                  onClick={() => void handleCopyActiveFragment()}
                  className="pressable inline-flex items-center gap-1.5 h-8 px-3.5 rounded-lg bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white text-[12px] font-medium cursor-pointer"
                >
                  {copied ? (
                    <>
                      <Check size={13.5} strokeWidth={2} />
                      Copied
                    </>
                  ) : (
                    <>
                      <Copy size={13} strokeWidth={1.6} />
                      Copy Value
                    </>
                  )}
                </button>
              </div>
            </div>
          ) : (
            <CodeEditor
              fragmentKey={`${draft.snippetId}:${activeFragment.id}`}
              value={activeFragment.code}
              language={activeFragment.language}
              theme={theme}
              fontSize={editorFontSize}
              readOnly={isDeleted}
              onChange={(code) => updateActiveFragment({ code })}
            />
          )}
        </div>

        {notesOpen && (
          <>
            <ResizeHandle
              orientation={notesLayout === "side" ? "vertical" : "horizontal"}
              ariaLabel="Resize Markdown notes drawer"
              value={notesLayout === "side" ? notesSideWidth : notesBottomHeight}
              min={notesLayout === "side" ? 240 : 140}
              max={notesLayout === "side" ? 520 : 440}
              invert
              onResize={
                notesLayout === "side" ? setNotesSideWidth : setNotesBottomHeight
              }
              onReset={() =>
                notesLayout === "side"
                  ? setNotesSideWidth(DEFAULT_LAYOUT.notesSideWidth)
                  : setNotesBottomHeight(DEFAULT_LAYOUT.notesBottomHeight)
              }
            />
            <NotesDrawer
              notes={draft.notes}
              mode={notesMode}
              layout={notesLayout}
              sizePx={notesLayout === "side" ? notesSideWidth : notesBottomHeight}
              readOnly={isDeleted}
              onChange={(notes) => scheduleAutoSave({ ...draft, notes })}
              onModeChange={setNotesMode}
              onLayoutChange={setNotesLayout}
              onClose={() => setNotesOpen(false)}
            />
          </>
        )}
      </div>

      {/* Subtle Minimal Footer */}
      <footer className="h-6 px-4 flex items-center justify-between bg-[var(--bg-sidebar)] border-t border-[var(--border-hairline)] text-[10.5px] text-[var(--text-muted)] shrink-0 tabular-nums">
        <div className="flex items-center gap-3">
          <span>{activeLangDef.label}</span>
          <span>
            {lineCount} {lineCount === 1 ? "line" : "lines"}
          </span>
          {isFocusedWidth && <span>Focused ({editorMaxWidth}px)</span>}
        </div>
        <span>Local SQLite</span>
      </footer>
      </div>
    </main>
  );
}
