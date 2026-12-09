import { useEffect, useState } from "react";
import { Sidebar } from "./components/Sidebar";
import { SnippetList } from "./components/SnippetList";
import { EditorPane } from "./components/EditorPane";
import { CommandPalette } from "./components/CommandPalette";
import { QuickCaptureModal } from "./components/QuickCaptureModal";
import { ShortcutsModal } from "./components/ShortcutsModal";
import { ToastContainer } from "./components/ToastContainer";
import { ResizeHandle } from "./components/ResizeHandle";
import { DEFAULT_LAYOUT, useSnippetStore } from "./store/useSnippetStore";
import { isTauriRuntime } from "./lib/ipc";

export function App() {
  const {
    initialize,
    sidebarCollapsed,
    sidebarWidth,
    listWidth,
    setSidebarWidth,
    setListWidth,
    setIsResizingPane,
  } = useSnippetStore();

  const [viewportWidth, setViewportWidth] = useState(
    typeof window !== "undefined" ? window.innerWidth : 1280,
  );

  useEffect(() => {
    const onResize = () => setViewportWidth(window.innerWidth);
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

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

  // Keep at least 360px reserved for the editor pane on narrower windows
  const maxSidebarAllowed = Math.max(
    180,
    Math.min(340, viewportWidth - listWidth - 360),
  );
  const effectiveSidebarWidth = sidebarCollapsed
    ? 0
    : Math.min(sidebarWidth, maxSidebarAllowed);
  const maxListAllowed = Math.max(
    230,
    Math.min(440, viewportWidth - effectiveSidebarWidth - 360),
  );
  const effectiveListWidth = Math.min(listWidth, maxListAllowed);

  return (
    <div className="h-screen w-screen flex overflow-hidden bg-[var(--bg-canvas)] text-[var(--text-primary)]">
      <Sidebar widthPx={effectiveSidebarWidth} />
      {!sidebarCollapsed && (
        <ResizeHandle
          orientation="vertical"
          ariaLabel="Resize sidebar pane"
          value={effectiveSidebarWidth}
          min={180}
          max={maxSidebarAllowed}
          onResize={setSidebarWidth}
          onReset={() => setSidebarWidth(DEFAULT_LAYOUT.sidebarWidth)}
          onDraggingChange={setIsResizingPane}
        />
      )}
      <SnippetList widthPx={effectiveListWidth} />
      <ResizeHandle
        orientation="vertical"
        ariaLabel="Resize snippet list pane"
        value={effectiveListWidth}
        min={230}
        max={maxListAllowed}
        onResize={setListWidth}
        onReset={() => setListWidth(DEFAULT_LAYOUT.listWidth)}
        onDraggingChange={setIsResizingPane}
      />
      <EditorPane />

      <CommandPalette />
      <QuickCaptureModal />
      <ShortcutsModal />
      <ToastContainer />
    </div>
  );
}

export default App;
