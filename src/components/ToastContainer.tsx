import { AlertCircle, CheckCircle2, Info } from "lucide-react";
import { useSnippetStore } from "../store/useSnippetStore";

export function ToastContainer() {
  const toasts = useSnippetStore((s) => s.toasts);
  if (toasts.length === 0) return null;

  return (
    <div
      className="fixed bottom-9 right-4 z-50 flex flex-col gap-2 pointer-events-none"
      aria-live="polite"
    >
      {toasts.map((toast) => (
        <div
          key={toast.id}
          className="glass-modal anim-toast-in px-3 py-2 rounded-lg flex items-center gap-2 text-[12px] text-[var(--text-primary)]"
        >
          {toast.tone === "success" ? (
            <CheckCircle2 size={14} strokeWidth={1.7} className="text-[var(--success)] shrink-0" />
          ) : toast.tone === "error" ? (
            <AlertCircle size={14} strokeWidth={1.7} className="text-[var(--danger)] shrink-0" />
          ) : (
            <Info size={14} strokeWidth={1.7} className="text-[var(--accent)] shrink-0" />
          )}
          <span>{toast.text}</span>
        </div>
      ))}
    </div>
  );
}
