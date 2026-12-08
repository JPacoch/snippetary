import {
  Command,
  FolderPlus,
  KeyRound,
  Keyboard,
  Plus,
  Upload,
  Zap,
} from "lucide-react";
import { useSnippetStore } from "../store/useSnippetStore";
import { AppLogo } from "./AppLogo";

export function WelcomeScreen() {
  const {
    counts,
    activeView,
    searchQuery,
    createSnippet,
    createSecret,
    requestNewFolder,
    setQuickCaptureOpen,
    importLibrary,
    setCommandPaletteOpen,
    setShortcutsModalOpen,
  } = useSnippetStore();

  const isBrandNew = counts.all === 0 && counts.trash === 0 && !searchQuery;

  const actions = [
    {
      title: "New Snippet",
      description: "Start a multi-file code snippet with syntax highlighting",
      shortcut: "Ctrl N",
      icon: Plus,
      accent: true,
      onClick: () => void createSnippet(),
    },
    {
      title: "New Secret",
      description: "Store API keys, tokens, or .env blocks masked by default",
      shortcut: "Ctrl Shift N",
      icon: KeyRound,
      accent: false,
      onClick: () => void createSecret(),
    },
    {
      title: "New Folder",
      description: "Organize snippets and secrets into nested folders",
      shortcut: null,
      icon: FolderPlus,
      accent: false,
      onClick: () => requestNewFolder(),
    },
    {
      title: "Quick Capture",
      description: "Turn your clipboard into a snippet or secret instantly",
      shortcut: "Alt Shift S",
      icon: Zap,
      accent: false,
      onClick: () => setQuickCaptureOpen(true),
    },
  ];

  return (
    <main className="flex-1 min-w-0 h-full flex flex-col items-center justify-center bg-[var(--bg-canvas)] px-8 py-10 overflow-y-auto">
      <div className="anim-content-in w-full max-w-[520px] flex flex-col items-center text-center">
        {/* Emblem */}
        <div className="relative mb-5">
          <div
            className="absolute inset-0 rounded-2xl blur-2xl opacity-25 pointer-events-none"
            style={{ background: "var(--accent)" }}
          />
          <AppLogo size={52} className="relative shadow-lg rounded-[14px]" />
        </div>

        <h1 className="text-[20px] font-semibold tracking-[-0.03em] text-[var(--text-primary)] mb-1.5">
          {isBrandNew
            ? "Welcome to Snippetary"
            : activeView === "trash"
              ? "Trash is empty"
              : "No snippet selected"}
        </h1>
        <p className="text-[13px] text-[var(--text-secondary)] max-w-[360px] mb-8 leading-relaxed">
          {isBrandNew
            ? "A quiet, local-first home for your code snippets, multi-file fragments, and Markdown notes."
            : "Pick a snippet from the list or jump right into something new."}
        </p>

        {/* Action Cards */}
        <div className="w-full grid grid-cols-2 gap-2.5 text-left mb-7">
          {actions.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.title}
                type="button"
                onClick={item.onClick}
                className={`pressable group flex flex-col gap-2.5 p-3.5 rounded-xl border text-left cursor-pointer ${
                  item.accent
                    ? "bg-[var(--accent-soft)] border-[var(--accent)]/30 hover:border-[var(--accent)]/60"
                    : "bg-[var(--bg-sidebar)] border-[var(--border-hairline)] hover:bg-[var(--bg-hover)] hover:border-[var(--border-strong)]"
                }`}
              >
                <div className="flex items-center justify-between">
                  <div
                    className={`w-7 h-7 rounded-lg flex items-center justify-center ui-transition ${
                      item.accent
                        ? "bg-[var(--accent)] text-white"
                        : "bg-[var(--bg-canvas)] border border-[var(--border-hairline)] text-[var(--text-secondary)] group-hover:text-[var(--text-primary)]"
                    }`}
                  >
                    <Icon size={14.5} strokeWidth={1.6} />
                  </div>
                  {item.shortcut && (
                    <span className="kbd-cap opacity-80 group-hover:opacity-100">
                      {item.shortcut}
                    </span>
                  )}
                </div>
                <div>
                  <div className="text-[13px] font-medium text-[var(--text-primary)] tracking-[-0.01em]">
                    {item.title}
                  </div>
                  <div className="text-[11.5px] text-[var(--text-muted)] mt-0.5 leading-snug">
                    {item.description}
                  </div>
                </div>
              </button>
            );
          })}
        </div>

        {/* Quiet Shortcut Bar */}
        <div className="flex items-center flex-wrap justify-center gap-4 text-[11.5px] text-[var(--text-muted)]">
          <button
            type="button"
            onClick={() => setCommandPaletteOpen(true)}
            className="pressable inline-flex items-center gap-1.5 hover:text-[var(--text-primary)] cursor-pointer"
          >
            <Command size={12} strokeWidth={1.5} />
            <span>Command Palette</span>
            <span className="kbd-cap">Ctrl K</span>
          </button>
          <span className="opacity-30">·</span>
          <button
            type="button"
            onClick={() => void importLibrary()}
            className="pressable inline-flex items-center gap-1.5 hover:text-[var(--text-primary)] cursor-pointer"
          >
            <Upload size={12} strokeWidth={1.5} />
            <span>Import JSON</span>
          </button>
          <span className="opacity-30">·</span>
          <button
            type="button"
            onClick={() => setShortcutsModalOpen(true)}
            className="pressable inline-flex items-center gap-1.5 hover:text-[var(--text-primary)] cursor-pointer"
          >
            <Keyboard size={12} strokeWidth={1.5} />
            <span>Shortcuts</span>
            <span className="kbd-cap">?</span>
          </button>
        </div>
      </div>
    </main>
  );
}
