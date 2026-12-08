export interface Folder {
  id: string;
  name: string;
  parentId: string | null;
  icon: string;
  sortOrder: number;
  createdAt: string;
  snippetCount: number;
}

export interface Tag {
  id: string;
  name: string;
  color: string;
  snippetCount: number;
}

export interface Fragment {
  id: string;
  snippetId: string;
  label: string;
  language: string;
  code: string;
  sortOrder: number;
}

export type ItemType = "snippet" | "secret";

export interface Snippet {
  id: string;
  folderId: string | null;
  title: string;
  notes: string;
  itemType: ItemType;
  isFavorite: boolean;
  isDeleted: boolean;
  createdAt: string;
  updatedAt: string;
  fragments: Fragment[];
  tags: Tag[];
}

export interface FragmentInput {
  id?: string;
  label: string;
  language: string;
  code: string;
  sortOrder?: number;
}

export interface CreateSnippetInput {
  folderId?: string | null;
  title: string;
  notes?: string;
  itemType?: ItemType;
  isFavorite?: boolean;
  fragments?: FragmentInput[];
  tagNames?: string[];
}

export interface UpdateSnippetInput {
  id: string;
  folderId?: string | null;
  title?: string;
  notes?: string;
  itemType?: ItemType;
  isFavorite?: boolean;
  isDeleted?: boolean;
  fragments?: FragmentInput[];
  tagNames?: string[];
}

export type LibraryView = "all" | "favorites" | "secrets" | "uncategorized" | "trash";
export type SortBy = "updated" | "created" | "title" | "oldest";
export type ThemeMode = "dark" | "light";
export type NotesMode = "rendered" | "raw";
export type NotesLayout = "bottom" | "side";
export type SaveState = "idle" | "saving" | "saved" | "error";

export interface SearchQuery {
  query?: string;
  view?: LibraryView;
  folderId?: string | null;
  tagId?: string | null;
  language?: string | null;
  sortBy?: SortBy;
}

export interface LibraryCounts {
  all: number;
  favorites: number;
  secrets: number;
  uncategorized: number;
  trash: number;
}

export interface FolderMutation {
  action: "create" | "update" | "delete";
  id?: string;
  name?: string;
  parentId?: string | null;
  icon?: string;
  sortOrder?: number;
}

export interface TagMutation {
  action: "create" | "update" | "delete";
  id?: string;
  name?: string;
  color?: string;
}

export interface ExportArchive {
  version: number;
  exportedAt: string;
  folders: Folder[];
  tags: Tag[];
  snippets: Snippet[];
}

export interface ImportSummary {
  foldersImported: number;
  tagsImported: number;
  snippetsImported: number;
}
