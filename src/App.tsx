import { useEffect } from "react";
import { Sidebar } from "./components/Sidebar";
import { SnippetList } from "./components/SnippetList";
import { EditorPane } from "./components/EditorPane";
import { CommandPalette } from "./components/CommandPalette";
import { QuickCaptureModal } from "./components/QuickCaptureModal";
import { ShortcutsModal } from "./components/ShortcutsModal";
import { ToastContainer } from "./components/ToastContainer";
import { useSnippetStore } from "./store/useSnippetStore";
import { isTauriRuntime } from "./lib/ipc";

export function App() {
  const initialize = useSnippetStore((s) => s.initialize);

  useEffect(() => {
    void initialize();
  }, [initialize]);

  // Listen for native Tauri global shortcut event (Alt+Shift+S)
  useEffect(() => {
    if (!isTauriRuntime()) return;
    let unlisten: (() => void) | undefined;

    void (async () => {
      try {
        const { listen } = await import("@tauri-apps/api/event");
        unlisten = await listen("snippetary://quick-capture", () => {
          useSnippetStore.getState().setQuickCaptureOpen(true);
        });
      } catch {
        // ignore if event bridge unavailable
      }
    })();

    return () => {
      unlisten?.();
    };
  }, []);

  // Global keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const mod = e.ctrlKey || e.metaKey;
      const key = e.key.toLowerCase();
      const store = useSnippetStore.getState();

      if (mod && key === "k") {
        e.preventDefault();
        store.setCommandPaletteOpen(!store.commandPaletteOpen);
        return;
      }

      if (mod && !e.shiftKey && key === "n") {
        e.preventDefault();
        void store.createSnippet();
        return;
      }

      if (mod && e.shiftKey && key === "n") {
        e.preventDefault();
        void store.createSecret();
        return;
      }

      if (mod && e.shiftKey && key === "c") {
        e.preventDefault();
        window.dispatchEvent(new CustomEvent("snippetary:copy-active"));
        return;
      }

      if (mod && !e.shiftKey && key === "b") {
        e.preventDefault();
        store.toggleSidebar();
        return;
      }

      if (mod && !e.shiftKey && key === "j") {
        e.preventDefault();
        store.setNotesOpen(!store.notesOpen);
        return;
      }

      if (e.altKey && e.shiftKey && key === "s") {
        e.preventDefault();
        store.setQuickCaptureOpen(true);
        return;
      }

      if (e.key === "?" && !mod && !e.altKey) {
        const tag = (e.target as HTMLElement | null)?.tagName;
        const isEditable =
          tag === "INPUT" ||
          tag === "TEXTAREA" ||
          tag === "SELECT" ||
          (e.target as HTMLElement | null)?.isContentEditable ||
          Boolean((e.target as HTMLElement | null)?.closest(".cm-editor"));
        if (!isEditable) {
          e.preventDefault();
          store.setShortcutsModalOpen(!store.shortcutsModalOpen);
        }
      }

      if (e.key === "Escape") {
        if (store.shortcutsModalOpen) store.setShortcutsModalOpen(false);
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  return (
    <div className="h-screen w-screen flex overflow-hidden bg-[var(--bg-canvas)] text-[var(--text-primary)]">
      <Sidebar />
      <SnippetList />
      <EditorPane />

      <CommandPalette />
      <QuickCaptureModal />
      <ShortcutsModal />
      <ToastContainer />
    </div>
  );
}

export default App;
