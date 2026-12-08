import { Keyboard, X } from "lucide-react";
import { useSnippetStore } from "../store/useSnippetStore";
import { AnimatedModal } from "./AnimatedModal";

const SHORTCUTS = [
  { keys: ["Ctrl", "K"], desc: "Open Command Palette" },
  { keys: ["Ctrl", "N"], desc: "Create new snippet" },
  { keys: ["Ctrl", "Shift", "N"], desc: "Create new secret" },
  { keys: ["Ctrl", "Shift", "C"], desc: "Copy active code fragment" },
  { keys: ["Alt", "Shift", "S"], desc: "Global Quick Capture" },
  { keys: ["Ctrl", "B"], desc: "Toggle sidebar" },
  { keys: ["Ctrl", "J"], desc: "Toggle Markdown notes" },
  { keys: ["Ctrl", "F"], desc: "Find in active editor" },
  { keys: ["?"], desc: "Show keyboard shortcuts" },
];

export function ShortcutsModal() {
  const { shortcutsModalOpen, setShortcutsModalOpen } = useSnippetStore();

  return (
    <AnimatedModal
      open={shortcutsModalOpen}
      onClose={() => setShortcutsModalOpen(false)}
      align="center"
      ariaLabel="Keyboard Shortcuts"
      maxWidthClass="max-w-[420px]"
    >
      <div className="h-11 px-4 flex items-center justify-between border-b border-[var(--border-hairline)]">
        <div className="flex items-center gap-2">
          <Keyboard size={14.5} strokeWidth={1.5} className="text-[var(--accent)]" />
          <span className="text-[13px] font-semibold tracking-[-0.01em] text-[var(--text-primary)]">
            Keyboard Shortcuts
          </span>
        </div>
        <button
          type="button"
          onClick={() => setShortcutsModalOpen(false)}
          className="pressable w-6 h-6 rounded-md flex items-center justify-center text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)]"
        >
          <X size={14} strokeWidth={1.5} />
        </button>
      </div>

      <div className="p-3 divide-y divide-[var(--border-hairline)]">
        {SHORTCUTS.map((item) => (
          <div
            key={item.desc}
            className="py-2 px-1 flex items-center justify-between gap-4"
          >
            <span className="text-[12.5px] text-[var(--text-secondary)]">
              {item.desc}
            </span>
            <div className="flex items-center gap-1 shrink-0">
              {item.keys.map((k) => (
                <span key={k} className="kbd-cap">
                  {k}
                </span>
              ))}
            </div>
          </div>
        ))}
      </div>
    </AnimatedModal>
  );
}
