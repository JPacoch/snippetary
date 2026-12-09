import { useMemo, useRef, useState } from "react";
import { Hash, Plus, X } from "lucide-react";
import type { Tag } from "../types/snippet";

interface TagInputProps {
  tags: Tag[];
  allTags: Tag[];
  disabled?: boolean;
  onChange: (nextTagNames: string[]) => void;
}

export function TagInput({ tags, allTags, disabled = false, onChange }: TagInputProps) {
  const [inputValue, setInputValue] = useState("");
  const [focused, setFocused] = useState(false);
  const [highlightIdx, setHighlightIdx] = useState(0);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const currentNames = useMemo(
    () => new Set(tags.map((t) => t.name.toLowerCase())),
    [tags],
  );

  const suggestions = useMemo(() => {
    const q = inputValue.trim().replace(/^#+/, "").toLowerCase();
    return allTags
      .filter((t) => !currentNames.has(t.name.toLowerCase()))
      .filter((t) => (!q ? true : t.name.toLowerCase().includes(q)))
      .slice(0, 6);
  }, [allTags, currentNames, inputValue]);

  const addTag = (raw: string) => {
    const clean = raw.trim().replace(/^#+/, "").trim();
    if (!clean) return;
    if (currentNames.has(clean.toLowerCase())) {
      setInputValue("");
      return;
    }
    onChange([...tags.map((t) => t.name), clean]);
    setInputValue("");
    setHighlightIdx(0);
  };

  const removeTag = (name: string) => {
    onChange(tags.filter((t) => t.name !== name).map((t) => t.name));
  };

  return (
    <div className="relative flex items-center gap-1.5 flex-wrap">
      {tags.map((tag) => (
        <span
          key={tag.id || tag.name}
          className="inline-flex items-center gap-1 pl-2 pr-1 py-0.5 rounded-full text-[11px] bg-[var(--bg-hover)] border border-[var(--border-hairline)] text-[var(--text-primary)]"
        >
          <span
            className="w-1.5 h-1.5 rounded-full shrink-0"
            style={{ backgroundColor: tag.color }}
          />
          <span>{tag.name}</span>
          {!disabled && (
            <button
              type="button"
              onClick={() => removeTag(tag.name)}
              className="p-0.5 rounded-full text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--border-hairline)]"
              aria-label={`Remove tag ${tag.name}`}
            >
              <X size={10} strokeWidth={1.75} />
            </button>
          )}
        </span>
      ))}

      {!disabled && (
        <div className="relative">
          <div className="flex items-center gap-1 px-1.5 py-0.5 rounded-md hover:bg-[var(--bg-hover)] focus-within:bg-[var(--bg-input)] border border-transparent focus-within:border-[var(--border-strong)] ui-transition">
            <Hash size={11} strokeWidth={1.5} className="text-[var(--text-muted)]" />
            <input
              ref={inputRef}
              type="text"
              value={inputValue}
              onFocus={() => {
                setFocused(true);
                setHighlightIdx(0);
              }}
              onBlur={() => {
                window.setTimeout(() => setFocused(false), 140);
              }}
              onChange={(e) => {
                setInputValue(e.target.value);
                setHighlightIdx(0);
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === ",") {
                  e.preventDefault();
                  const trimmed = inputValue.trim().replace(/^#+/, "");
                  if (!trimmed && suggestions[highlightIdx]) {
                    addTag(suggestions[highlightIdx].name);
                  } else if (
                    suggestions[highlightIdx] &&
                    suggestions[highlightIdx].name.toLowerCase() === trimmed.toLowerCase()
                  ) {
                    addTag(suggestions[highlightIdx].name);
                  } else if (trimmed) {
                    addTag(trimmed);
                  }
                } else if (e.key === "Backspace" && !inputValue && tags.length > 0) {
                  removeTag(tags[tags.length - 1].name);
                } else if (e.key === "ArrowDown" && suggestions.length > 0) {
                  e.preventDefault();
                  setHighlightIdx((i) => (i + 1) % suggestions.length);
                } else if (e.key === "ArrowUp" && suggestions.length > 0) {
                  e.preventDefault();
                  setHighlightIdx((i) => (i - 1 + suggestions.length) % suggestions.length);
                } else if (e.key === "Escape") {
                  setFocused(false);
                  inputRef.current?.blur();
                }
              }}
              placeholder="Add tag..."
              className="w-20 focus:w-28 bg-transparent text-[11.5px] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] outline-none ui-transition"
            />
          </div>

          {focused && (suggestions.length > 0 || inputValue.trim()) && (
            <div className="anim-popover-in absolute left-0 top-full mt-1 w-48 rounded-lg menu-surface py-1 z-30">
              {suggestions.map((sug, i) => (
                <button
                  key={sug.id}
                  type="button"
                  onMouseDown={(e) => {
                    e.preventDefault();
                    addTag(sug.name);
                  }}
                  className={`w-full flex items-center gap-2 px-2.5 py-1.5 text-left text-[12px] ui-transition ${
                    i === highlightIdx
                      ? "bg-[var(--bg-active)] text-[var(--text-primary)]"
                      : "text-[var(--text-secondary)] hover:bg-[var(--bg-hover)]"
                  }`}
                >
                  <span
                    className="w-2 h-2 rounded-full shrink-0"
                    style={{ backgroundColor: sug.color }}
                  />
                  <span className="flex-1 truncate">{sug.name}</span>
                  <span className="text-[10.5px] text-[var(--text-muted)] tabular-nums">
                    {sug.snippetCount}
                  </span>
                </button>
              ))}

              {inputValue.trim() &&
                !suggestions.some(
                  (s) =>
                    s.name.toLowerCase() ===
                    inputValue.trim().replace(/^#+/, "").toLowerCase(),
                ) && (
                  <button
                    type="button"
                    onMouseDown={(e) => {
                      e.preventDefault();
                      addTag(inputValue);
                    }}
                    className="w-full flex items-center gap-2 px-2.5 py-1.5 text-left text-[12px] text-[var(--accent)] hover:bg-[var(--bg-hover)] border-t border-[var(--border-hairline)] mt-0.5"
                  >
                    <Plus size={12} strokeWidth={1.75} />
                    <span className="truncate">
                      Create &ldquo;{inputValue.trim().replace(/^#+/, "")}&rdquo;
                    </span>
                  </button>
                )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
