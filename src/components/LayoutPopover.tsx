import { useEffect, useRef, useState } from "react";
import { RotateCcw, SlidersHorizontal } from "lucide-react";
import { useSnippetStore } from "../store/useSnippetStore";
import { CustomSlider } from "./CustomSlider";

export function LayoutPopover() {
  const {
    sidebarCollapsed,
    sidebarWidth,
    listWidth,
    editorWidthMode,
    editorMaxWidth,
    editorFontSize,
    setSidebarWidth,
    setListWidth,
    setEditorWidthMode,
    setEditorMaxWidth,
    setEditorFontSize,
    resetLayout,
  } = useSnippetStore();

  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("mousedown", onPointerDown);
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("mousedown", onPointerDown);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  return (
    <div ref={rootRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-haspopup="dialog"
        aria-expanded={open}
        title="Workspace & pane layout"
        className={`pressable w-7 h-7 rounded-md flex items-center justify-center outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]/50 cursor-pointer ${
          open || editorWidthMode === "focused"
            ? "text-[var(--accent)] bg-[var(--accent-soft)]"
            : "text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)]"
        }`}
      >
        <SlidersHorizontal size={13.5} strokeWidth={1.6} />
      </button>

      {open && (
        <div
          role="dialog"
          aria-label="Workspace layout settings"
          className="anim-popover-in absolute right-0 top-full mt-1.5 w-[264px] rounded-xl menu-surface p-3.5 space-y-4 z-40"
        >
          <div className="flex items-center justify-between">
            <span className="text-[12px] font-semibold tracking-[-0.01em] text-[var(--text-primary)]">
              Workspace Layout
            </span>
            <button
              type="button"
              onClick={resetLayout}
              title="Reset pane sizes and workspace width"
              className="pressable inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[11px] text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] cursor-pointer"
            >
              <RotateCcw size={11} strokeWidth={1.6} />
              Reset
            </button>
          </div>

          {/* Workspace Width Mode */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-[11.5px]">
              <span className="text-[var(--text-secondary)]">Main Workspace</span>
              <div className="inline-flex items-center rounded-md bg-[var(--bg-input)] p-0.5 border border-[var(--border-hairline)]">
                <button
                  type="button"
                  onClick={() => setEditorWidthMode("full")}
                  className={`pressable px-2 py-0.5 rounded text-[11px] cursor-pointer ${
                    editorWidthMode === "full"
                      ? "bg-[var(--bg-elevated)] text-[var(--text-primary)] font-medium shadow-2xs"
                      : "text-[var(--text-muted)] hover:text-[var(--text-secondary)]"
                  }`}
                >
                  Full
                </button>
                <button
                  type="button"
                  onClick={() => setEditorWidthMode("focused")}
                  className={`pressable px-2 py-0.5 rounded text-[11px] cursor-pointer ${
                    editorWidthMode === "focused"
                      ? "bg-[var(--bg-elevated)] text-[var(--text-primary)] font-medium shadow-2xs"
                      : "text-[var(--text-muted)] hover:text-[var(--text-secondary)]"
                  }`}
                >
                  Focused
                </button>
              </div>
            </div>

            <CustomSlider
              label="Focused Max Width"
              value={editorMaxWidth}
              min={680}
              max={1440}
              step={20}
              valueText={editorWidthMode === "full" ? "Fluid" : `${editorMaxWidth}px`}
              onChange={setEditorMaxWidth}
            />
          </div>

          <div className="border-t border-[var(--border-hairline)] pt-3 space-y-3">
            <CustomSlider
              label="Sidebar Width"
              value={sidebarWidth}
              min={180}
              max={340}
              step={4}
              valueText={sidebarCollapsed ? "Hidden" : `${sidebarWidth}px`}
              disabled={sidebarCollapsed}
              onChange={setSidebarWidth}
            />

            <CustomSlider
              label="Snippet List Width"
              value={listWidth}
              min={230}
              max={440}
              step={4}
              valueText={`${listWidth}px`}
              onChange={setListWidth}
            />

            <CustomSlider
              label="Code Font Size"
              value={editorFontSize}
              min={11}
              max={17}
              step={1}
              valueText={`${editorFontSize}px`}
              onChange={setEditorFontSize}
            />
          </div>
        </div>
      )}
    </div>
  );
}
