import { useEffect, useState } from "react";
import { ClipboardPaste, X, Zap } from "lucide-react";
import { useSnippetStore } from "../store/useSnippetStore";
import { api } from "../lib/ipc";
import {
  LANGUAGES,
  detectLanguageFromFilename,
  replaceFilenameExtension,
} from "../lib/languages";
import { AnimatedModal } from "./AnimatedModal";

export function QuickCaptureModal() {
  const {
    quickCaptureOpen,
    folders,
    activeFolderId,
    setQuickCaptureOpen,
    createSnippet,
  } = useSnippetStore();

  const [title, setTitle] = useState("");
  const [filename, setFilename] = useState("snippet.ts");
  const [language, setLanguage] = useState("typescript");
  const [folderId, setFolderId] = useState<string>("");
  const [tagsText, setTagsText] = useState("");
  const [code, setCode] = useState("");

  useEffect(() => {
    if (!quickCaptureOpen) return;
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

  const handleSave = async () => {
    const tagNames = tagsText
      .split(",")
      .map((t) => t.trim().replace(/^#+/, ""))
      .filter(Boolean);

    await createSnippet({
      folderId: folderId || null,
      title: title.trim() || "Quick Capture",
      notes: "",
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

  return (
    <AnimatedModal
      open={quickCaptureOpen}
      onClose={() => setQuickCaptureOpen(false)}
      ariaLabel="Quick Capture Snippet"
      maxWidthClass="max-w-[540px]"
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
          <span className="kbd-cap">Alt Shift S</span>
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
          <select
            value={language}
            onChange={(e) => handleLanguageChange(e.target.value)}
            className="h-8 px-2 rounded-lg bg-[var(--bg-input)] border border-[var(--border-hairline)] focus:border-[var(--accent)] text-[12px] text-[var(--text-primary)] outline-none ui-transition"
          >
            {LANGUAGES.map((l) => (
              <option key={l.id} value={l.id} className="bg-[var(--bg-elevated)]">
                {l.label}
              </option>
            ))}
          </select>
          <select
            value={folderId}
            onChange={(e) => setFolderId(e.target.value)}
            className="h-8 px-2 rounded-lg bg-[var(--bg-input)] border border-[var(--border-hairline)] focus:border-[var(--accent)] text-[12px] text-[var(--text-primary)] outline-none ui-transition"
          >
            <option value="" className="bg-[var(--bg-elevated)]">
              Uncategorized
            </option>
            {folders.map((f) => (
              <option key={f.id} value={f.id} className="bg-[var(--bg-elevated)]">
                {f.name}
              </option>
            ))}
          </select>
        </div>

        <textarea
          rows={7}
          value={code}
          onChange={(e) => setCode(e.target.value)}
          placeholder="Paste or write code here..."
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
