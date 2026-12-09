import { useMemo } from "react";
import { marked } from "marked";
import {
  Code,
  Columns2,
  Eye,
  FileText,
  Rows2,
  X,
} from "lucide-react";
import type { NotesLayout, NotesMode } from "../types/snippet";

marked.setOptions({
  gfm: true,
  breaks: true,
});

function sanitizeHtml(html: string): string {
  return html
    .replace(/<script[\s\S]*?>[\s\S]*?<\/script>/gi, "")
    .replace(/\son\w+="[^"]*"/gi, "")
    .replace(/\son\w+='[^']*'/gi, "")
    .replace(/javascript:/gi, "");
}

interface NotesDrawerProps {
  notes: string;
  mode: NotesMode;
  layout: NotesLayout;
  sizePx: number;
  readOnly?: boolean;
  onChange: (value: string) => void;
  onModeChange: (mode: NotesMode) => void;
  onLayoutChange: (layout: NotesLayout) => void;
  onClose: () => void;
}

export function NotesDrawer({
  notes,
  mode,
  layout,
  sizePx,
  readOnly = false,
  onChange,
  onModeChange,
  onLayoutChange,
  onClose,
}: NotesDrawerProps) {
  const renderedHtml = useMemo(() => {
    if (!notes.trim()) return "";
    const parsed = marked.parse(notes, { async: false });
    return sanitizeHtml(typeof parsed === "string" ? parsed : "");
  }, [notes]);

  const isSide = layout === "side";

  return (
    <div
      style={isSide ? { width: `${sizePx}px` } : { height: `${sizePx}px` }}
      className={`flex flex-col bg-[var(--bg-sidebar)] shrink-0 ${
        isSide
          ? "anim-drawer-side h-full border-l border-[var(--border-hairline)]"
          : "anim-drawer-up w-full border-t border-[var(--border-hairline)]"
      }`}
    >
      {/* Notes Toolbar */}
      <div className="h-9 px-3 flex items-center justify-between border-b border-[var(--border-hairline)] shrink-0">
        <div className="flex items-center gap-1.5 text-[11.5px] font-medium text-[var(--text-secondary)]">
          <FileText size={13} strokeWidth={1.5} className="text-[var(--text-muted)]" />
          <span>Markdown Notes</span>
        </div>

        <div className="flex items-center gap-1">
          {/* Rendered / Raw segmented control */}
          <div className="flex items-center rounded-md bg-[var(--bg-input)] p-0.5 border border-[var(--border-hairline)]">
            <button
              type="button"
              onClick={() => onModeChange("rendered")}
              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] ui-transition ${
                mode === "rendered"
                  ? "bg-[var(--bg-elevated)] text-[var(--text-primary)] font-medium shadow-2xs"
                  : "text-[var(--text-muted)] hover:text-[var(--text-secondary)]"
              }`}
            >
              <Eye size={11} strokeWidth={1.5} />
              Preview
            </button>
            <button
              type="button"
              onClick={() => onModeChange("raw")}
              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] ui-transition ${
                mode === "raw"
                  ? "bg-[var(--bg-elevated)] text-[var(--text-primary)] font-medium shadow-2xs"
                  : "text-[var(--text-muted)] hover:text-[var(--text-secondary)]"
              }`}
            >
              <Code size={11} strokeWidth={1.5} />
              Raw
            </button>
          </div>

          <button
            type="button"
            onClick={() => onLayoutChange(isSide ? "bottom" : "side")}
            title={isSide ? "Dock notes to bottom" : "Dock notes to right split"}
            className="w-6 h-6 rounded flex items-center justify-center text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] ui-transition"
          >
            {isSide ? (
              <Rows2 size={13} strokeWidth={1.5} />
            ) : (
              <Columns2 size={13} strokeWidth={1.5} />
            )}
          </button>

          <button
            type="button"
            onClick={onClose}
            title="Hide notes drawer"
            className="w-6 h-6 rounded flex items-center justify-center text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] ui-transition"
          >
            <X size={13} strokeWidth={1.5} />
          </button>
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 min-h-0 overflow-y-auto">
        {mode === "raw" ? (
          <textarea
            value={notes}
            readOnly={readOnly}
            onChange={(e) => onChange(e.target.value)}
            placeholder="Write Markdown notes, usage instructions, links, or caveats..."
            className="w-full h-full resize-none bg-transparent px-4 py-3 text-[12.5px] leading-relaxed text-[var(--text-primary)] placeholder:text-[var(--text-muted)] outline-none font-mono"
          />
        ) : notes.trim() ? (
          <div
            onDoubleClick={() => {
              if (!readOnly) onModeChange("raw");
            }}
            title={readOnly ? undefined : "Double-click to edit Markdown"}
            className="notes-prose selectable px-4 py-3"
            dangerouslySetInnerHTML={{ __html: renderedHtml }}
          />
        ) : (
          <button
            type="button"
            disabled={readOnly}
            onClick={() => onModeChange("raw")}
            className="w-full h-full flex flex-col items-center justify-center text-center px-6 text-[var(--text-muted)] hover:text-[var(--text-secondary)] ui-transition cursor-pointer"
          >
            <span className="text-[12px]">No notes yet</span>
            <span className="text-[11px] opacity-75 mt-0.5">
              Click to add Markdown notes for this snippet
            </span>
          </button>
        )}
      </div>
    </div>
  );
}
