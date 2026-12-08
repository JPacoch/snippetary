import type {
  CreateSnippetInput,
  ExportArchive,
  Folder,
  FolderMutation,
  ImportSummary,
  LibraryCounts,
  SearchQuery,
  Snippet,
  Tag,
  TagMutation,
  UpdateSnippetInput,
} from "../types/snippet";
import { triggerBrowserDownload } from "./format";

export function isTauriRuntime(): boolean {
  return typeof window !== "undefined" && "__TAURI_INTERNALS__" in window;
}

async function tauriInvoke<T>(cmd: string, args?: Record<string, unknown>): Promise<T> {
  const { invoke } = await import("@tauri-apps/api/core");
  return invoke<T>(cmd, args);
}

// ============================================================================
// Browser Preview Local Engine (used only when running outside Tauri shell)
// ============================================================================

const STORAGE_KEY = "snippetary.local.v2";

interface LocalStoreData {
  folders: Folder[];
  tags: Tag[];
  snippets: Snippet[];
}

const TAG_PALETTE = [
  "#5E6AD2",
  "#26B5CE",
  "#4CB782",
  "#F2C94C",
  "#EB5757",
  "#9B51E0",
  "#F2994A",
  "#56CCF2",
];

function uid(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

function pickTagColor(name: string): string {
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = (hash * 31 + name.charCodeAt(i)) >>> 0;
  }
  return TAG_PALETTE[hash % TAG_PALETTE.length];
}

function createEmptyStore(): LocalStoreData {
  return {
    folders: [],
    tags: [],
    snippets: [],
  };
}

function loadLocal(): LocalStoreData {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as LocalStoreData;
      if (Array.isArray(parsed.snippets) && Array.isArray(parsed.folders)) {
        return parsed;
      }
    }
  } catch {
    // fallback to empty workspace
  }
  const empty = createEmptyStore();
  saveLocal(empty);
  return empty;
}

function saveLocal(data: LocalStoreData): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // ignore quota issues
  }
}

function resolveTags(data: LocalStoreData, names: string[]): Tag[] {
  const seen = new Set<string>();
  const result: Tag[] = [];
  for (const raw of names) {
    const clean = raw.trim().replace(/^#+/, "").trim();
    if (!clean) continue;
    const key = clean.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);

    let existing = data.tags.find((t) => t.name.toLowerCase() === key);
    if (!existing) {
      existing = {
        id: uid(),
        name: clean,
        color: pickTagColor(clean),
        snippetCount: 0,
      };
      data.tags.push(existing);
    }
    result.push({ ...existing });
  }
  return result;
}

function descendantFolderIds(folders: Folder[], rootId: string): Set<string> {
  const ids = new Set<string>([rootId]);
  let changed = true;
  while (changed) {
    changed = false;
    for (const f of folders) {
      if (f.parentId && ids.has(f.parentId) && !ids.has(f.id)) {
        ids.add(f.id);
        changed = true;
      }
    }
  }
  return ids;
}

function guessLanguage(code: string): [string, string] {
  const s = code.trim();
  if (s.startsWith("{") || s.startsWith("[")) return ["data.json", "json"];
  if (s.includes("fn ") && s.includes("->")) return ["snippet.rs", "rust"];
  if (/\b(SELECT|CREATE TABLE|WITH RECURSIVE)\b/i.test(s)) return ["query.sql", "sql"];
  if (s.includes("def ") && s.includes(":")) return ["snippet.py", "python"];
  if (s.startsWith("#!/")) return ["script.sh", "bash"];
  if (s.includes("import ") && (s.includes("interface ") || s.includes(": "))) return ["snippet.ts", "typescript"];
  if (s.includes("<div") || s.includes("<!doctype")) return ["snippet.html", "html"];
  return ["snippet.txt", "plaintext"];
}

// ============================================================================
// Public Unified API
// ============================================================================

export const api = {
  async searchSnippets(query: SearchQuery): Promise<Snippet[]> {
    if (isTauriRuntime()) {
      return tauriInvoke<Snippet[]>("search_snippets", { query });
    }

    const data = loadLocal();
    const view = query.view ?? "all";
    const raw = (query.query ?? "").trim();
    const tokens = raw.split(/\s+/).filter(Boolean);
    const hashTags = tokens
      .filter((t) => t.startsWith("#") && t.length > 1)
      .map((t) => t.slice(1).toLowerCase());
    const textTerms = tokens
      .filter((t) => !t.startsWith("#"))
      .map((t) => t.toLowerCase());

    const allowedFolders = query.folderId
      ? descendantFolderIds(data.folders, query.folderId)
      : null;

    let list = data.snippets.filter((s) => {
      if (view === "trash") {
        if (!s.isDeleted) return false;
      } else {
        if (s.isDeleted) return false;
        if (view === "favorites" && !s.isFavorite) return false;
        if (view === "secrets" && s.itemType !== "secret") return false;
        if (view === "uncategorized" && s.folderId !== null) return false;
      }

      if (allowedFolders && (!s.folderId || !allowedFolders.has(s.folderId))) {
        return false;
      }
      if (query.tagId && !s.tags.some((t) => t.id === query.tagId)) {
        return false;
      }
      if (query.language && query.language !== "all") {
        if (!s.fragments.some((f) => f.language.toLowerCase() === query.language!.toLowerCase())) {
          return false;
        }
      }
      for (const ht of hashTags) {
        if (!s.tags.some((t) => t.name.toLowerCase().startsWith(ht))) {
          return false;
        }
      }
      if (textTerms.length > 0) {
        const isSecret = s.itemType === "secret";
        const haystack = [
          s.title,
          s.notes,
          s.tags.map((t) => t.name).join(" "),
          s.fragments
            .map((f) => (isSecret ? `${f.label} ${f.language}` : `${f.label} ${f.language} ${f.code}`))
            .join("\n"),
        ]
          .join("\n")
          .toLowerCase();
        for (const term of textTerms) {
          if (!haystack.includes(term)) return false;
        }
      }
      return true;
    });

    const sortBy = query.sortBy ?? "updated";
    list = [...list].sort((a, b) => {
      if (sortBy === "created") return b.createdAt.localeCompare(a.createdAt);
      if (sortBy === "oldest") return a.updatedAt.localeCompare(b.updatedAt);
      if (sortBy === "title") return a.title.toLowerCase().localeCompare(b.title.toLowerCase());
      return b.updatedAt.localeCompare(a.updatedAt);
    });

    return list;
  },

  async getLibraryCounts(): Promise<LibraryCounts> {
    if (isTauriRuntime()) {
      return tauriInvoke<LibraryCounts>("get_library_counts");
    }
    const data = loadLocal();
    const active = data.snippets.filter((s) => !s.isDeleted);
    return {
      all: active.length,
      favorites: active.filter((s) => s.isFavorite).length,
      secrets: active.filter((s) => s.itemType === "secret").length,
      uncategorized: active.filter((s) => s.folderId === null).length,
      trash: data.snippets.filter((s) => s.isDeleted).length,
    };
  },

  async createSnippet(input: CreateSnippetInput): Promise<Snippet> {
    if (isTauriRuntime()) {
      return tauriInvoke<Snippet>("create_snippet", { input });
    }
    const data = loadLocal();
    const id = uid();
    const now = new Date().toISOString();
    const itemType = input.itemType === "secret" ? "secret" : "snippet";
    const fragsInput =
      input.fragments && input.fragments.length > 0
        ? input.fragments
        : itemType === "secret"
          ? [{ label: ".env", language: "ini", code: "", sortOrder: 0 }]
          : [{ label: "main.ts", language: "typescript", code: "", sortOrder: 0 }];

    const snippet: Snippet = {
      id,
      folderId: input.folderId ?? null,
      title: input.title.trim() || (itemType === "secret" ? "Untitled Secret" : "Untitled Snippet"),
      notes: input.notes ?? "",
      itemType,
      isFavorite: input.isFavorite ?? false,
      isDeleted: false,
      createdAt: now,
      updatedAt: now,
      fragments: fragsInput.map((f, idx) => ({
        id: f.id ?? uid(),
        snippetId: id,
        label: f.label.trim() || `fragment-${idx + 1}`,
        language: (f.language || "plaintext").toLowerCase(),
        code: f.code ?? "",
        sortOrder: f.sortOrder ?? idx,
      })),
      tags: resolveTags(data, input.tagNames ?? []),
    };
    data.snippets.unshift(snippet);
    saveLocal(data);
    return snippet;
  },

  async updateSnippet(input: UpdateSnippetInput): Promise<Snippet> {
    if (isTauriRuntime()) {
      return tauriInvoke<Snippet>("update_snippet", { input });
    }
    const data = loadLocal();
    const idx = data.snippets.findIndex((s) => s.id === input.id);
    if (idx === -1) throw new Error(`Snippet ${input.id} not found`);

    const existing = data.snippets[idx];
    const updated: Snippet = {
      ...existing,
      folderId: "folderId" in input ? (input.folderId ?? null) : existing.folderId,
      title: input.title !== undefined ? input.title : existing.title,
      notes: input.notes !== undefined ? input.notes : existing.notes,
      itemType: input.itemType !== undefined ? input.itemType : (existing.itemType ?? "snippet"),
      isFavorite: input.isFavorite !== undefined ? input.isFavorite : existing.isFavorite,
      isDeleted: input.isDeleted !== undefined ? input.isDeleted : existing.isDeleted,
      updatedAt: new Date().toISOString(),
      fragments:
        input.fragments !== undefined
          ? (input.fragments.length > 0
              ? input.fragments
              : [{ label: "fragment-1", language: "plaintext", code: "" }]
            ).map((f, i) => ({
              id: f.id ?? uid(),
              snippetId: existing.id,
              label: f.label.trim() || `fragment-${i + 1}`,
              language: (f.language || "plaintext").toLowerCase(),
              code: f.code ?? "",
              sortOrder: f.sortOrder ?? i,
            }))
          : existing.fragments,
      tags: input.tagNames !== undefined ? resolveTags(data, input.tagNames) : existing.tags,
    };

    data.snippets[idx] = updated;
    saveLocal(data);
    return updated;
  },

  async duplicateSnippet(id: string): Promise<Snippet> {
    if (isTauriRuntime()) {
      return tauriInvoke<Snippet>("duplicate_snippet", { id });
    }
    const data = loadLocal();
    const existing = data.snippets.find((s) => s.id === id);
    if (!existing) throw new Error("Snippet not found");
    return this.createSnippet({
      folderId: existing.folderId,
      title: `${existing.title} (Copy)`,
      notes: existing.notes,
      itemType: existing.itemType ?? "snippet",
      isFavorite: existing.isFavorite,
      fragments: existing.fragments.map((f) => ({
        label: f.label,
        language: f.language,
        code: f.code,
        sortOrder: f.sortOrder,
      })),
      tagNames: existing.tags.map((t) => t.name),
    });
  },

  async softDeleteSnippet(id: string): Promise<Snippet> {
    if (isTauriRuntime()) {
      return tauriInvoke<Snippet>("soft_delete_snippet", { id });
    }
    return this.updateSnippet({ id, isDeleted: true });
  },

  async restoreSnippet(id: string): Promise<Snippet> {
    if (isTauriRuntime()) {
      return tauriInvoke<Snippet>("restore_snippet", { id });
    }
    return this.updateSnippet({ id, isDeleted: false });
  },

  async permanentlyDeleteSnippet(id: string): Promise<void> {
    if (isTauriRuntime()) {
      return tauriInvoke<void>("permanently_delete_snippet", { id });
    }
    const data = loadLocal();
    data.snippets = data.snippets.filter((s) => s.id !== id);
    saveLocal(data);
  },

  async emptyTrash(): Promise<number> {
    if (isTauriRuntime()) {
      return tauriInvoke<number>("empty_trash");
    }
    const data = loadLocal();
    const before = data.snippets.length;
    data.snippets = data.snippets.filter((s) => !s.isDeleted);
    saveLocal(data);
    return before - data.snippets.length;
  },

  async listFolders(): Promise<Folder[]> {
    if (isTauriRuntime()) {
      return tauriInvoke<Folder[]>("list_folders");
    }
    const data = loadLocal();
    const active = data.snippets.filter((s) => !s.isDeleted);
    return data.folders
      .map((f) => ({
        ...f,
        snippetCount: active.filter((s) => s.folderId === f.id).length,
      }))
      .sort((a, b) => a.sortOrder - b.sortOrder || a.name.localeCompare(b.name));
  },

  async manageFolders(mutation: FolderMutation): Promise<Folder | null> {
    if (isTauriRuntime()) {
      return tauriInvoke<Folder | null>("manage_folders", { mutation });
    }
    const data = loadLocal();
    if (mutation.action === "create") {
      const name = mutation.name?.trim();
      if (!name) throw new Error("Folder name required");
      const folder: Folder = {
        id: uid(),
        name,
        parentId: mutation.parentId ?? null,
        icon: mutation.icon ?? "folder",
        sortOrder: mutation.sortOrder ?? data.folders.length,
        createdAt: new Date().toISOString(),
        snippetCount: 0,
      };
      data.folders.push(folder);
      saveLocal(data);
      return folder;
    }
    if (mutation.action === "update" && mutation.id) {
      const folder = data.folders.find((f) => f.id === mutation.id);
      if (!folder) throw new Error("Folder not found");
      if (mutation.name?.trim()) folder.name = mutation.name.trim();
      if ("parentId" in mutation && mutation.parentId !== folder.id) {
        folder.parentId = mutation.parentId ?? null;
      }
      if (mutation.icon) folder.icon = mutation.icon;
      saveLocal(data);
      return folder;
    }
    if (mutation.action === "delete" && mutation.id) {
      const toDelete = descendantFolderIds(data.folders, mutation.id);
      data.folders = data.folders.filter((f) => !toDelete.has(f.id));
      for (const s of data.snippets) {
        if (s.folderId && toDelete.has(s.folderId)) {
          s.folderId = null;
        }
      }
      saveLocal(data);
      return null;
    }
    return null;
  },

  async listTags(): Promise<Tag[]> {
    if (isTauriRuntime()) {
      return tauriInvoke<Tag[]>("list_tags");
    }
    const data = loadLocal();
    const active = data.snippets.filter((s) => !s.isDeleted);
    return data.tags
      .map((t) => ({
        ...t,
        snippetCount: active.filter((s) => s.tags.some((st) => st.id === t.id)).length,
      }))
      .sort((a, b) => b.snippetCount - a.snippetCount || a.name.localeCompare(b.name));
  },

  async manageTags(mutation: TagMutation): Promise<Tag | null> {
    if (isTauriRuntime()) {
      return tauriInvoke<Tag | null>("manage_tags", { mutation });
    }
    const data = loadLocal();
    if (mutation.action === "create" && mutation.name?.trim()) {
      const [tag] = resolveTags(data, [mutation.name]);
      if (mutation.color && tag) {
        const ref = data.tags.find((t) => t.id === tag.id);
        if (ref) ref.color = mutation.color;
        tag.color = mutation.color;
      }
      saveLocal(data);
      return tag ?? null;
    }
    if (mutation.action === "delete" && mutation.id) {
      data.tags = data.tags.filter((t) => t.id !== mutation.id);
      for (const s of data.snippets) {
        s.tags = s.tags.filter((t) => t.id !== mutation.id);
      }
      saveLocal(data);
      return null;
    }
    return null;
  },

  async exportLibraryJson(): Promise<string> {
    if (isTauriRuntime()) {
      return tauriInvoke<string>("export_library_json");
    }
    const data = loadLocal();
    const archive: ExportArchive = {
      version: 1,
      exportedAt: new Date().toISOString(),
      folders: data.folders,
      tags: data.tags,
      snippets: data.snippets,
    };
    return JSON.stringify(archive, null, 2);
  },

  async importLibraryJson(json: string): Promise<ImportSummary> {
    if (isTauriRuntime()) {
      return tauriInvoke<ImportSummary>("import_library_json", { json });
    }
    const archive = JSON.parse(json) as ExportArchive;
    const data = loadLocal();
    let foldersImported = 0;
    let tagsImported = 0;
    let snippetsImported = 0;

    for (const f of archive.folders ?? []) {
      if (!data.folders.some((x) => x.id === f.id)) {
        data.folders.push(f);
        foldersImported++;
      }
    }
    for (const t of archive.tags ?? []) {
      if (!data.tags.some((x) => x.name.toLowerCase() === t.name.toLowerCase())) {
        data.tags.push(t);
        tagsImported++;
      }
    }
    for (const s of archive.snippets ?? []) {
      const exists = data.snippets.some((x) => x.id === s.id);
      const id = exists ? uid() : s.id;
      data.snippets.unshift({
        ...s,
        id,
        itemType: s.itemType === "secret" ? "secret" : "snippet",
        fragments: (s.fragments ?? []).map((fr) => ({
          ...fr,
          id: exists ? uid() : fr.id,
          snippetId: id,
        })),
        tags: resolveTags(data, (s.tags ?? []).map((t) => t.name)),
      });
      snippetsImported++;
    }
    saveLocal(data);
    return { foldersImported, tagsImported, snippetsImported };
  },

  async copyText(text: string): Promise<void> {
    if (isTauriRuntime()) {
      try {
        const { writeText } = await import("@tauri-apps/plugin-clipboard-manager");
        await writeText(text);
        return;
      } catch {
        // fallback to navigator
      }
    }
    await navigator.clipboard.writeText(text);
  },

  async readClipboardText(): Promise<string> {
    if (isTauriRuntime()) {
      try {
        const { readText } = await import("@tauri-apps/plugin-clipboard-manager");
        return (await readText()) ?? "";
      } catch {
        return "";
      }
    }
    try {
      return await navigator.clipboard.readText();
    } catch {
      return "";
    }
  },

  async createFromClipboard(folderId?: string | null): Promise<Snippet> {
    if (isTauriRuntime()) {
      return tauriInvoke<Snippet>("create_snippet_from_clipboard", { folderId: folderId ?? null });
    }
    const clip = await this.readClipboardText();
    const firstLine = clip.trim().split("\n")[0]?.trim().slice(0, 48) || "Quick Capture";
    const [label, language] = guessLanguage(clip);
    return this.createSnippet({
      folderId: folderId ?? null,
      title: firstLine,
      notes: "Captured via Quick Capture (`Alt+Shift+S`).",
      fragments: [{ label, language, code: clip }],
      tagNames: ["quick-capture"],
    });
  },

  async saveTextFile(defaultFilename: string, content: string, filterName: string, extensions: string[]): Promise<boolean> {
    if (isTauriRuntime()) {
      const { save } = await import("@tauri-apps/plugin-dialog");
      const { writeTextFile } = await import("@tauri-apps/plugin-fs");
      const filePath = await save({
        defaultPath: defaultFilename,
        filters: [{ name: filterName, extensions }],
      });
      if (!filePath) return false;
      await writeTextFile(filePath, content);
      return true;
    }
    const mime = extensions.includes("json")
      ? "application/json;charset=utf-8"
      : "text/plain;charset=utf-8";
    triggerBrowserDownload(defaultFilename, content, mime);
    return true;
  },

  async openJsonFile(): Promise<string | null> {
    if (isTauriRuntime()) {
      const { open } = await import("@tauri-apps/plugin-dialog");
      const { readTextFile } = await import("@tauri-apps/plugin-fs");
      const selected = await open({
        multiple: false,
        filters: [{ name: "Snippetary Backup", extensions: ["json"] }],
      });
      if (!selected || typeof selected !== "string") return null;
      return readTextFile(selected);
    }
    return new Promise((resolve) => {
      const input = document.createElement("input");
      input.type = "file";
      input.accept = ".json,application/json";
      input.onchange = async () => {
        const file = input.files?.[0];
        if (!file) return resolve(null);
        resolve(await file.text());
      };
      input.click();
    });
  },
};
