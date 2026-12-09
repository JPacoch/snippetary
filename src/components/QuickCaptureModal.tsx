import { useEffect, useMemo, useState } from "react";
import { ClipboardPaste, Code2, Folder as FolderIcon, KeyRound, X, Zap } from "lucide-react";
import { useSnippetStore } from "../store/useSnippetStore";
import { api } from "../lib/ipc";
import {
  LANGUAGES,
  detectLanguageFromFilename,
  getLanguageDef,
  replaceFilenameExtension,
} from "../lib/languages";
import { AnimatedModal } from "./AnimatedModal";
import { CustomSelect, type SelectOption } from "./CustomSelect";
import type { ItemType } from "../types/snippet";

const QUICK_LANG_OPTIONS: SelectOption[] = LANGUAGES.map((l) => ({
  value: l.id,
  label: l.label,
  color: l.color,
  badge: l.shortLabel,
}));

export function QuickCaptureModal() {
  const {
    quickCaptureOpen,
    folders,
    activeFolderId,
    setQuickCaptureOpen,
    createSnippet,
  } = useSnippetStore();

  const [itemType, setItemType] = useState<ItemType>("snippet");
  const [title, setTitle] = useState("");
  const [filename, setFilename] = useState("snippet.ts");
  const [language, setLanguage] = useState("typescript");
  const [folderId, setFolderId] = useState<string>("");
  const [tagsText, setTagsText] = useState("");
  const [code, setCode] = useState("");

  useEffect(() => {
    if (!quickCaptureOpen) return;
    setItemType("snippet");
    setFilename("snippet.ts");
    setLanguage("typescript");
    setFolderId(activeFolderId ?? "");
    setTagsText("");

    void (async () => {
      const clip = await api.readClipboardText();
      if (clip.trim()) {
        setCode(clip);
        const firstLine = clip.trim().split("\n")[0]?.trim().slice(0, 52) || "Quick Capture";
        setTitle(firstLine);
      } else {
        setCode("");
        setTitle("");
      }
    })();
  }, [quickCaptureOpen, activeFolderId]);

  const handleLanguageChange = (nextLang: string) => {
    setLanguage(nextLang);
    setFilename((prev) => replaceFilenameExtension(prev, nextLang));
  };

  const handleFilenameChange = (nextFilename: string) => {
    setFilename(nextFilename);
    const detected = detectLanguageFromFilename(nextFilename);
    if (detected) setLanguage(detected);
  };

  const handleItemTypeChange = (nextType: ItemType) => {
    setItemType(nextType);
    if (nextType === "secret" && (filename === "snippet.ts" || filename.startsWith("snippet."))) {
      setLanguage("ini");
      setFilename(".env");
    } else if (nextType === "snippet" && filename === ".env") {
      setLanguage("typescript");
      setFilename("snippet.ts");
    }
  };

  const handleSave = async () => {
    const tagNames = tagsText
      .split(",")
      .map((t) => t.trim().replace(/^#+/, ""))
      .filter(Boolean);

    await createSnippet({
      folderId: folderId || null,
      title: title.trim() || (itemType === "secret" ? "Quick Secret" : "Quick Capture"),
      notes: "",
      itemType,
      fragments: [
        {
          label: filename.trim() || replaceFilenameExtension("snippet", language),
          language,
          code,
          sortOrder: 0,
        },
      ],
      tagNames,
    });
    setQuickCaptureOpen(false);
  };

  const folderOptions: SelectOption[] = useMemo(
    () => [
      { value: "", label: "Uncategorized" },
      ...folders.map((f) => ({ value: f.id, label: f.name })),
    ],
    [folders],
  );

  const activeLangDef = getLanguageDef(language);

  return (
    <AnimatedModal
      open={quickCaptureOpen}
      onClose={() => setQuickCaptureOpen(false)}
      ariaLabel="Quick Capture Snippet"
      maxWidthClass="max-w-[540px]"
      overflowVisible
      onKeyDown={(e) => {
        if (e.key === "Escape") setQuickCaptureOpen(false);
        if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
          e.preventDefault();
          void handleSave();
        }
      }}
    >
      <div className="h-11 px-4 flex items-center justify-between border-b border-[var(--border-hairline)]">
        <div className="flex items-center gap-2">
          <Zap size={14} strokeWidth={1.6} className="text-[var(--accent)]" />
          <span className="text-[13px] font-semibold tracking-[-0.01em] text-[var(--text-primary)]">
            Quick Capture
          </span>
          <div className="ml-1 flex items-center rounded-md bg-[var(--bg-input)] p-0.5 border border-[var(--border-hairline)]">
            <button
              type="button"
              onClick={() => handleItemTypeChange("snippet")}
              className={`pressable inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] ${
                itemType === "snippet"
                  ? "bg-[var(--bg-elevated)] text-[var(--text-primary)] font-medium shadow-2xs"
                  : "text-[var(--text-muted)] hover:text-[var(--text-secondary)]"
              }`}
            >
              <Code2 size={11} strokeWidth={1.5} />
              Snippet
            </button>
            <button
              type="button"
              onClick={() => handleItemTypeChange("secret")}
              className={`pressable inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] ${
                itemType === "secret"
                  ? "bg-[var(--bg-elevated)] text-[var(--warning)] font-medium shadow-2xs"
                  : "text-[var(--text-muted)] hover:text-[var(--text-secondary)]"
              }`}
            >
              <KeyRound size={11} strokeWidth={1.5} />
              Secret
            </button>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setQuickCaptureOpen(false)}
          className="pressable w-6 h-6 rounded-md flex items-center justify-center text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)]"
        >
          <X size={14} strokeWidth={1.5} />
        </button>
      </div>

      <div className="p-4 space-y-3">
        <input
          autoFocus
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Snippet title..."
          className="w-full h-9 px-3 rounded-lg bg-[var(--bg-input)] border border-[var(--border-hairline)] focus:border-[var(--accent)] text-[13px] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] outline-none ui-transition"
        />

        <div className="grid grid-cols-3 gap-2">
          <input
            type="text"
            value={filename}
            onChange={(e) => handleFilenameChange(e.target.value)}
            placeholder="Filename (e.g. main.rs)"
            className="h-8 px-2.5 rounded-lg bg-[var(--bg-input)] border border-[var(--border-hairline)] focus:border-[var(--accent)] text-[12px] text-[var(--text-primary)] outline-none ui-transition"
          />
          <CustomSelect
            value={language}
            options={QUICK_LANG_OPTIONS}
            onChange={handleLanguageChange}
            ariaLabel="Quick capture language"
            leadingDotColor={activeLangDef.color}
            searchable
            searchPlaceholder="Search language..."
            size="md"
            triggerClassName="w-full bg-[var(--bg-input)] border-[var(--border-hairline)] hover:border-[var(--border-strong)] text-[var(--text-primary)]"
            menuClassName="w-[216px]"
          />
          <CustomSelect
            value={folderId}
            options={folderOptions}
            onChange={setFolderId}
            ariaLabel="Quick capture folder"
            leadingIcon={<FolderIcon size={12} strokeWidth={1.5} />}
            searchable={folderOptions.length > 6}
            searchPlaceholder="Find folder..."
            align="right"
            size="md"
            triggerClassName="w-full bg-[var(--bg-input)] border-[var(--border-hairline)] hover:border-[var(--border-strong)] text-[var(--text-primary)]"
            menuClassName="w-[196px]"
          />
        </div>

        <textarea
          rows={7}
          value={code}
          onChange={(e) => setCode(e.target.value)}
          placeholder={
            itemType === "secret"
              ? "Paste API keys, tokens, or .env variables (masked by default)..."
              : "Paste or write code here..."
          }
          className="w-full p-3 rounded-lg bg-[var(--bg-canvas)] border border-[var(--border-hairline)] focus:border-[var(--accent)] font-mono text-[12.5px] leading-relaxed text-[var(--text-primary)] placeholder:text-[var(--text-muted)] outline-none resize-none ui-transition"
        />

        <input
          type="text"
          value={tagsText}
          onChange={(e) => setTagsText(e.target.value)}
          placeholder="Tags (comma-separated, optional)"
          className="w-full h-8 px-2.5 rounded-lg bg-[var(--bg-input)] border border-[var(--border-hairline)] focus:border-[var(--accent)] text-[12px] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] outline-none ui-transition"
        />
      </div>

      <div className="px-4 py-2.5 border-t border-[var(--border-hairline)] flex items-center justify-between">
        <button
          type="button"
          onClick={async () => {
            const clip = await api.readClipboardText();
            if (clip) setCode(clip);
          }}
          className="pressable inline-flex items-center gap-1.5 text-[12px] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
        >
          <ClipboardPaste size={13.5} strokeWidth={1.5} />
          Paste Clipboard
        </button>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setQuickCaptureOpen(false)}
            className="pressable px-3 py-1.5 rounded-md text-[12px] text-[var(--text-secondary)] hover:bg-[var(--bg-hover)]"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => void handleSave()}
            className="pressable inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-md bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white text-[12px] font-medium"
          >
            Save Snippet
            <span className="text-[10px] opacity-80">Ctrl ↵</span>
          </button>
        </div>
      </div>
    </AnimatedModal>
  );
}
