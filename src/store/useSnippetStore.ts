import { create } from "zustand";
import { api } from "../lib/ipc";
import type {
  CreateSnippetInput,
  Folder,
  LibraryCounts,
  LibraryView,
  NotesLayout,
  NotesMode,
  SaveState,
  Snippet,
  SortBy,
  Tag,
  ThemeMode,
  UpdateSnippetInput,
} from "../types/snippet";

export type EditorWidthMode = "full" | "focused";

export interface LayoutPreferences {
  sidebarWidth: number;
  listWidth: number;
  notesBottomHeight: number;
  notesSideWidth: number;
  editorWidthMode: EditorWidthMode;
  editorMaxWidth: number;
  editorFontSize: number;
}

export const DEFAULT_LAYOUT: LayoutPreferences = {
  sidebarWidth: 220,
  listWidth: 292,
  notesBottomHeight: 210,
  notesSideWidth: 320,
  editorWidthMode: "full",
  editorMaxWidth: 960,
  editorFontSize: 13,
};

const LAYOUT_STORAGE_KEY = "snippetary.layout.v1";

function loadLayoutPrefs(): LayoutPreferences {
  try {
    const raw = localStorage.getItem(LAYOUT_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<LayoutPreferences>;
      return {
        sidebarWidth: clampNum(parsed.sidebarWidth, 180, 340, DEFAULT_LAYOUT.sidebarWidth),
        listWidth: clampNum(parsed.listWidth, 230, 440, DEFAULT_LAYOUT.listWidth),
        notesBottomHeight: clampNum(parsed.notesBottomHeight, 140, 440, DEFAULT_LAYOUT.notesBottomHeight),
        notesSideWidth: clampNum(parsed.notesSideWidth, 240, 520, DEFAULT_LAYOUT.notesSideWidth),
        editorWidthMode: parsed.editorWidthMode === "focused" ? "focused" : "full",
        editorMaxWidth: clampNum(parsed.editorMaxWidth, 680, 1440, DEFAULT_LAYOUT.editorMaxWidth),
        editorFontSize: clampNum(parsed.editorFontSize, 11, 17, DEFAULT_LAYOUT.editorFontSize),
      };
    }
  } catch {
    // fallback to defaults
  }
  return { ...DEFAULT_LAYOUT };
}

function saveLayoutPrefs(prefs: LayoutPreferences) {
  try {
    localStorage.setItem(LAYOUT_STORAGE_KEY, JSON.stringify(prefs));
  } catch {
    // ignore storage errors
  }
}

function clampNum(val: unknown, min: number, max: number, fallback: number): number {
  if (typeof val !== "number" || !Number.isFinite(val)) return fallback;
  return Math.max(min, Math.min(max, Math.round(val)));
}

export interface ToastMessage {
  id: string;
  text: string;
  tone?: "default" | "success" | "error";
}

interface SnippetStore {
  // Library data
  snippets: Snippet[];
  folders: Folder[];
  tags: Tag[];
  counts: LibraryCounts;
  isLoading: boolean;

  // Navigation & filters
  activeView: LibraryView;
  activeFolderId: string | null;
  activeTagId: string | null;
  activeLanguage: string;
  sortBy: SortBy;
  searchQuery: string;

  // Editor state
  selectedSnippetId: string | null;
  activeFragmentId: string | null;
  saveState: SaveState;
  notesOpen: boolean;
  notesMode: NotesMode;
  notesLayout: NotesLayout;

  // UI chrome
  theme: ThemeMode;
  sidebarCollapsed: boolean;
  sidebarWidth: number;
  listWidth: number;
  notesBottomHeight: number;
  notesSideWidth: number;
  editorWidthMode: EditorWidthMode;
  editorMaxWidth: number;
  editorFontSize: number;
  isResizingPane: boolean;
  commandPaletteOpen: boolean;
  quickCaptureOpen: boolean;
  shortcutsModalOpen: boolean;
  newFolderRequestNonce: number;
  toasts: ToastMessage[];

  // Actions
  initialize: () => Promise<void>;
  refreshLibrary: (keepSelection?: boolean) => Promise<void>;
  setView: (view: LibraryView) => Promise<void>;
  setFolderFilter: (folderId: string | null) => Promise<void>;
  setTagFilter: (tagId: string | null) => Promise<void>;
  setLanguageFilter: (language: string) => Promise<void>;
  setSortBy: (sortBy: SortBy) => Promise<void>;
  setSearchQuery: (query: string) => Promise<void>;

  selectSnippet: (snippetId: string | null, fragmentId?: string | null) => void;
  setActiveFragmentId: (fragmentId: string) => void;

  createSnippet: (input?: Partial<CreateSnippetInput>) => Promise<Snippet>;
  createSecret: () => Promise<Snippet>;
  updateSnippet: (input: UpdateSnippetInput) => Promise<Snippet | null>;
  duplicateSnippet: (id: string) => Promise<void>;
  softDeleteSnippet: (id: string) => Promise<void>;
  restoreSnippet: (id: string) => Promise<void>;
  permanentlyDeleteSnippet: (id: string) => Promise<void>;
  emptyTrash: () => Promise<void>;

  createFolder: (name: string, parentId?: string | null) => Promise<void>;
  renameFolder: (id: string, name: string) => Promise<void>;
  deleteFolder: (id: string) => Promise<void>;
  deleteTag: (id: string) => Promise<void>;

  exportLibrary: () => Promise<void>;
  importLibrary: () => Promise<void>;
  captureFromClipboard: () => Promise<void>;

  toggleTheme: () => void;
  toggleSidebar: () => void;
  setSidebarWidth: (width: number) => void;
  setListWidth: (width: number) => void;
  setNotesBottomHeight: (height: number) => void;
  setNotesSideWidth: (width: number) => void;
  setEditorWidthMode: (mode: EditorWidthMode) => void;
  setEditorMaxWidth: (width: number) => void;
  setEditorFontSize: (size: number) => void;
  setIsResizingPane: (resizing: boolean) => void;
  resetLayout: () => void;
  setNotesOpen: (open: boolean) => void;
  setNotesMode: (mode: NotesMode) => void;
  setNotesLayout: (layout: NotesLayout) => void;
  setCommandPaletteOpen: (open: boolean) => void;
  setQuickCaptureOpen: (open: boolean) => void;
  setShortcutsModalOpen: (open: boolean) => void;
  requestNewFolder: () => void;
  setSaveState: (state: SaveState) => void;
  pushToast: (text: string, tone?: ToastMessage["tone"]) => void;
}

function getInitialTheme(): ThemeMode {
  try {
    const saved = localStorage.getItem("snippetary.theme");
    if (saved === "light" || saved === "dark") return saved;
  } catch {
    // default dark
  }
  return "dark";
}

function applyThemeToDom(theme: ThemeMode) {
  if (typeof document === "undefined") return;
  document.documentElement.classList.toggle("dark", theme === "dark");
  try {
    localStorage.setItem("snippetary.theme", theme);
  } catch {
    // ignore
  }
}

const initialLayout = loadLayoutPrefs();

export const useSnippetStore = create<SnippetStore>((set, get) => ({
  snippets: [],
  folders: [],
  tags: [],
  counts: { all: 0, favorites: 0, secrets: 0, uncategorized: 0, trash: 0 },
  isLoading: true,

  activeView: "all",
  activeFolderId: null,
  activeTagId: null,
  activeLanguage: "all",
  sortBy: "updated",
  searchQuery: "",

  selectedSnippetId: null,
  activeFragmentId: null,
  saveState: "idle",
  notesOpen: false,
  notesMode: "rendered",
  notesLayout: "bottom",

  theme: getInitialTheme(),
  sidebarCollapsed: false,
  sidebarWidth: initialLayout.sidebarWidth,
  listWidth: initialLayout.listWidth,
  notesBottomHeight: initialLayout.notesBottomHeight,
  notesSideWidth: initialLayout.notesSideWidth,
  editorWidthMode: initialLayout.editorWidthMode,
  editorMaxWidth: initialLayout.editorMaxWidth,
  editorFontSize: initialLayout.editorFontSize,
  isResizingPane: false,
  commandPaletteOpen: false,
  quickCaptureOpen: false,
  shortcutsModalOpen: false,
  newFolderRequestNonce: 0,
  toasts: [],

  initialize: async () => {
    applyThemeToDom(get().theme);
    await get().refreshLibrary(false);
    set({ isLoading: false });
  },

  refreshLibrary: async (keepSelection = true) => {
    const state = get();
    const [snippets, folders, tags, counts] = await Promise.all([
      api.searchSnippets({
        query: state.searchQuery,
        view: state.activeView,
        folderId: state.activeFolderId,
        tagId: state.activeTagId,
        language: state.activeLanguage === "all" ? null : state.activeLanguage,
        sortBy: state.sortBy,
      }),
      api.listFolders(),
      api.listTags(),
      api.getLibraryCounts(),
    ]);

    let nextSelectedId = keepSelection ? state.selectedSnippetId : null;
    if (!nextSelectedId || !snippets.some((s) => s.id === nextSelectedId)) {
      nextSelectedId = snippets[0]?.id ?? null;
    }

    const selected = snippets.find((s) => s.id === nextSelectedId) ?? null;
    let nextFragId = state.activeFragmentId;
    if (!selected) {
      nextFragId = null;
    } else if (!selected.fragments.some((f) => f.id === nextFragId)) {
      nextFragId = selected.fragments[0]?.id ?? null;
    }

    set({
      snippets,
      folders,
      tags,
      counts,
      selectedSnippetId: nextSelectedId,
      activeFragmentId: nextFragId,
    });
  },

  setView: async (view) => {
    set({
      activeView: view,
      activeFolderId: null,
      activeTagId: null,
    });
    await get().refreshLibrary(false);
  },

  setFolderFilter: async (folderId) => {
    set({
      activeView: "all",
      activeFolderId: folderId,
      activeTagId: null,
    });
    await get().refreshLibrary(false);
  },

  setTagFilter: async (tagId) => {
    set({
      activeView: "all",
      activeFolderId: null,
      activeTagId: tagId,
    });
    await get().refreshLibrary(false);
  },

  setLanguageFilter: async (language) => {
    set({ activeLanguage: language });
    await get().refreshLibrary(true);
  },

  setSortBy: async (sortBy) => {
    set({ sortBy });
    await get().refreshLibrary(true);
  },

  setSearchQuery: async (searchQuery) => {
    set({ searchQuery });
    await get().refreshLibrary(true);
  },

  selectSnippet: (snippetId, fragmentId) => {
    const snippet = get().snippets.find((s) => s.id === snippetId) ?? null;
    const targetFrag =
      fragmentId && snippet?.fragments.some((f) => f.id === fragmentId)
        ? fragmentId
        : (snippet?.fragments[0]?.id ?? null);
    set({
      selectedSnippetId: snippetId,
      activeFragmentId: targetFrag,
      saveState: "idle",
    });
  },

  setActiveFragmentId: (fragmentId) => set({ activeFragmentId: fragmentId }),

  createSnippet: async (input) => {
    const state = get();
    const defaultFolder =
      input?.folderId !== undefined
        ? input.folderId
        : state.activeFolderId ?? null;
    const itemType =
      input?.itemType ?? (state.activeView === "secrets" ? "secret" : "snippet");

    const created = await api.createSnippet({
      folderId: defaultFolder,
      title:
        input?.title ??
        (itemType === "secret" ? "Untitled Secret" : "Untitled Snippet"),
      notes: input?.notes ?? "",
      itemType,
      isFavorite: input?.isFavorite ?? state.activeView === "favorites",
      fragments:
        input?.fragments ??
        (itemType === "secret"
          ? [{ label: ".env", language: "ini", code: "", sortOrder: 0 }]
          : [{ label: "main.ts", language: "typescript", code: "", sortOrder: 0 }]),
      tagNames: input?.tagNames ?? [],
    });

    // If currently in Trash (or creating a secret outside secrets/all), ensure visibility
    if (state.activeView === "trash") {
      set({ activeView: "all", activeFolderId: null, activeTagId: null });
    }

    await get().refreshLibrary(false);
    set({
      selectedSnippetId: created.id,
      activeFragmentId: created.fragments[0]?.id ?? null,
    });
    get().pushToast(
      itemType === "secret" ? "Created new secret" : "Created new snippet",
      "success",
    );
    return created;
  },

  createSecret: async () => {
    return get().createSnippet({
      itemType: "secret",
      title: "Untitled Secret",
      fragments: [{ label: ".env", language: "ini", code: "", sortOrder: 0 }],
    });
  },

  updateSnippet: async (input) => {
    set({ saveState: "saving" });
    try {
      const updated = await api.updateSnippet(input);
      // Optimistically update in-place and refresh sidebar counts/tags
      const [folders, tags, counts] = await Promise.all([
        api.listFolders(),
        api.listTags(),
        api.getLibraryCounts(),
      ]);

      set((state) => {
        const exists = state.snippets.some((s) => s.id === updated.id);
        const snippets = exists
          ? state.snippets.map((s) => (s.id === updated.id ? updated : s))
          : state.snippets;

        // Ensure activeFragmentId remains valid
        let activeFragmentId = state.activeFragmentId;
        if (state.selectedSnippetId === updated.id) {
          if (!updated.fragments.some((f) => f.id === activeFragmentId)) {
            activeFragmentId = updated.fragments[0]?.id ?? null;
          }
        }

        return {
          snippets,
          folders,
          tags,
          counts,
          activeFragmentId,
          saveState: "saved",
        };
      });
      return updated;
    } catch {
      set({ saveState: "error" });
      get().pushToast("Failed to save snippet", "error");
      return null;
    }
  },

  duplicateSnippet: async (id) => {
    const dup = await api.duplicateSnippet(id);
    await get().refreshLibrary(false);
    set({
      selectedSnippetId: dup.id,
      activeFragmentId: dup.fragments[0]?.id ?? null,
    });
    get().pushToast("Snippet duplicated", "success");
  },

  softDeleteSnippet: async (id) => {
    await api.softDeleteSnippet(id);
    await get().refreshLibrary(false);
    get().pushToast("Moved to Trash");
  },

  restoreSnippet: async (id) => {
    await api.restoreSnippet(id);
    await get().refreshLibrary(false);
    get().pushToast("Snippet restored", "success");
  },

  permanentlyDeleteSnippet: async (id) => {
    await api.permanentlyDeleteSnippet(id);
    await get().refreshLibrary(false);
    get().pushToast("Permanently deleted");
  },

  emptyTrash: async () => {
    const removed = await api.emptyTrash();
    await get().refreshLibrary(false);
    get().pushToast(`Emptied Trash (${removed} removed)`);
  },

  createFolder: async (name, parentId = null) => {
    const clean = name.trim();
    if (!clean) return;
    await api.manageFolders({ action: "create", name: clean, parentId });
    await get().refreshLibrary(true);
    get().pushToast(`Folder "${clean}" created`, "success");
  },

  renameFolder: async (id, name) => {
    const clean = name.trim();
    if (!clean) return;
    await api.manageFolders({ action: "update", id, name: clean });
    await get().refreshLibrary(true);
  },

  deleteFolder: async (id) => {
    await api.manageFolders({ action: "delete", id });
    if (get().activeFolderId === id) {
      set({ activeFolderId: null });
    }
    await get().refreshLibrary(true);
    get().pushToast("Folder deleted");
  },

  deleteTag: async (id) => {
    await api.manageTags({ action: "delete", id });
    if (get().activeTagId === id) {
      set({ activeTagId: null });
    }
    await get().refreshLibrary(true);
    get().pushToast("Tag removed");
  },

  exportLibrary: async () => {
    try {
      const json = await api.exportLibraryJson();
      const stamp = new Date().toISOString().slice(0, 10);
      const saved = await api.saveTextFile(
        `snippetary-backup-${stamp}.json`,
        json,
        "JSON Archive",
        ["json"],
      );
      if (saved) {
        get().pushToast("Library exported as JSON", "success");
      }
    } catch {
      get().pushToast("Export failed", "error");
    }
  },

  importLibrary: async () => {
    try {
      const json = await api.openJsonFile();
      if (!json) return;
      const summary = await api.importLibraryJson(json);
      await get().refreshLibrary(false);
      get().pushToast(
        `Imported ${summary.snippetsImported} snippets, ${summary.foldersImported} folders`,
        "success",
      );
    } catch {
      get().pushToast("Import failed: invalid JSON archive", "error");
    }
  },

  captureFromClipboard: async () => {
    try {
      const created = await api.createFromClipboard(get().activeFolderId);
      if (get().activeView === "trash") {
        set({ activeView: "all", activeFolderId: null, activeTagId: null });
      }
      await get().refreshLibrary(false);
      set({
        selectedSnippetId: created.id,
        activeFragmentId: created.fragments[0]?.id ?? null,
      });
      get().pushToast("Captured snippet from clipboard", "success");
    } catch {
      set({ quickCaptureOpen: true });
    }
  },

  toggleTheme: () => {
    const next: ThemeMode = get().theme === "dark" ? "light" : "dark";
    applyThemeToDom(next);
    set({ theme: next });
  },

  toggleSidebar: () => set((s) => ({ sidebarCollapsed: !s.sidebarCollapsed })),
  setSidebarWidth: (width) => {
    const next = clampNum(width, 180, 340, DEFAULT_LAYOUT.sidebarWidth);
    set({ sidebarWidth: next });
    const s = get();
    saveLayoutPrefs({
      sidebarWidth: next,
      listWidth: s.listWidth,
      notesBottomHeight: s.notesBottomHeight,
      notesSideWidth: s.notesSideWidth,
      editorWidthMode: s.editorWidthMode,
      editorMaxWidth: s.editorMaxWidth,
      editorFontSize: s.editorFontSize,
    });
  },
  setListWidth: (width) => {
    const next = clampNum(width, 230, 440, DEFAULT_LAYOUT.listWidth);
    set({ listWidth: next });
    const s = get();
    saveLayoutPrefs({
      sidebarWidth: s.sidebarWidth,
      listWidth: next,
      notesBottomHeight: s.notesBottomHeight,
      notesSideWidth: s.notesSideWidth,
      editorWidthMode: s.editorWidthMode,
      editorMaxWidth: s.editorMaxWidth,
      editorFontSize: s.editorFontSize,
    });
  },
  setNotesBottomHeight: (height) => {
    const next = clampNum(height, 140, 440, DEFAULT_LAYOUT.notesBottomHeight);
    set({ notesBottomHeight: next });
    const s = get();
    saveLayoutPrefs({
      sidebarWidth: s.sidebarWidth,
      listWidth: s.listWidth,
      notesBottomHeight: next,
      notesSideWidth: s.notesSideWidth,
      editorWidthMode: s.editorWidthMode,
      editorMaxWidth: s.editorMaxWidth,
      editorFontSize: s.editorFontSize,
    });
  },
  setNotesSideWidth: (width) => {
    const next = clampNum(width, 240, 520, DEFAULT_LAYOUT.notesSideWidth);
    set({ notesSideWidth: next });
    const s = get();
    saveLayoutPrefs({
      sidebarWidth: s.sidebarWidth,
      listWidth: s.listWidth,
      notesBottomHeight: s.notesBottomHeight,
      notesSideWidth: next,
      editorWidthMode: s.editorWidthMode,
      editorMaxWidth: s.editorMaxWidth,
      editorFontSize: s.editorFontSize,
    });
  },
  setEditorWidthMode: (editorWidthMode) => {
    set({ editorWidthMode });
    const s = get();
    saveLayoutPrefs({
      sidebarWidth: s.sidebarWidth,
      listWidth: s.listWidth,
      notesBottomHeight: s.notesBottomHeight,
      notesSideWidth: s.notesSideWidth,
      editorWidthMode,
      editorMaxWidth: s.editorMaxWidth,
      editorFontSize: s.editorFontSize,
    });
  },
  setEditorMaxWidth: (width) => {
    const next = clampNum(width, 680, 1440, DEFAULT_LAYOUT.editorMaxWidth);
    set({ editorMaxWidth: next, editorWidthMode: "focused" });
    const s = get();
    saveLayoutPrefs({
      sidebarWidth: s.sidebarWidth,
      listWidth: s.listWidth,
      notesBottomHeight: s.notesBottomHeight,
      notesSideWidth: s.notesSideWidth,
      editorWidthMode: "focused",
      editorMaxWidth: next,
      editorFontSize: s.editorFontSize,
    });
  },
  setEditorFontSize: (size) => {
    const next = clampNum(size, 11, 17, DEFAULT_LAYOUT.editorFontSize);
    set({ editorFontSize: next });
    const s = get();
    saveLayoutPrefs({
      sidebarWidth: s.sidebarWidth,
      listWidth: s.listWidth,
      notesBottomHeight: s.notesBottomHeight,
      notesSideWidth: s.notesSideWidth,
      editorWidthMode: s.editorWidthMode,
      editorMaxWidth: s.editorMaxWidth,
      editorFontSize: next,
    });
  },
  setIsResizingPane: (isResizingPane) => set({ isResizingPane }),
  resetLayout: () => {
    set({ ...DEFAULT_LAYOUT });
    saveLayoutPrefs({ ...DEFAULT_LAYOUT });
    get().pushToast("Workspace layout reset to defaults");
  },
  setNotesOpen: (notesOpen) => set({ notesOpen }),
  setNotesMode: (notesMode) => set({ notesMode }),
  setNotesLayout: (notesLayout) => set({ notesLayout }),
  setCommandPaletteOpen: (commandPaletteOpen) => set({ commandPaletteOpen }),
  setQuickCaptureOpen: (quickCaptureOpen) => set({ quickCaptureOpen }),
  setShortcutsModalOpen: (shortcutsModalOpen) => set({ shortcutsModalOpen }),
  requestNewFolder: () =>
    set((s) => ({
      sidebarCollapsed: false,
      newFolderRequestNonce: s.newFolderRequestNonce + 1,
    })),
  setSaveState: (saveState) => set({ saveState }),

  pushToast: (text, tone = "default") => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    set((s) => ({ toasts: [...s.toasts.slice(-2), { id, text, tone }] }));
    window.setTimeout(() => {
      set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) }));
    }, 2600);
  },
}));
