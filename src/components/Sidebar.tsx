import { useEffect, useMemo, useRef, useState } from "react";
import {
  ChevronRight,
  Download,
  Folder as FolderIcon,
  FolderOpen,
  FolderPlus,
  Inbox,
  KeyRound,
  Keyboard,
  Layers,
  Moon,
  MoreHorizontal,
  PanelLeftClose,
  Pencil,
  Plus,
  Star,
  Sun,
  Trash2,
  Upload,
  X,
  Zap,
} from "lucide-react";
import { useSnippetStore } from "../store/useSnippetStore";
import { AppLogo } from "./AppLogo";
import type { Folder, LibraryView } from "../types/snippet";

interface FolderNode extends Folder {
  children: FolderNode[];
}

function buildFolderTree(folders: Folder[]): FolderNode[] {
  const map = new Map<string, FolderNode>();
  for (const f of folders) {
    map.set(f.id, { ...f, children: [] });
  }
  const roots: FolderNode[] = [];
  for (const node of map.values()) {
    if (node.parentId && map.has(node.parentId)) {
      map.get(node.parentId)!.children.push(node);
    } else {
      roots.push(node);
    }
  }
  return roots;
}

interface SidebarProps {
  widthPx: number;
}

export function Sidebar({ widthPx }: SidebarProps) {
  const {
    folders,
    tags,
    counts,
    activeView,
    activeFolderId,
    activeTagId,
    theme,
    sidebarCollapsed,
    isResizingPane,
    newFolderRequestNonce,
    setView,
    setFolderFilter,
    setTagFilter,
    createSnippet,
    createFolder,
    renameFolder,
    deleteFolder,
    deleteTag,
    exportLibrary,
    importLibrary,
    toggleTheme,
    toggleSidebar,
    setQuickCaptureOpen,
    setShortcutsModalOpen,
  } = useSnippetStore();

  const [expandedFolders, setExpandedFolders] = useState<Record<string, boolean>>({});
  const [creatingParentId, setCreatingParentId] = useState<string | null | undefined>(undefined);
  const [newFolderName, setNewFolderName] = useState("");
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renameValue, setRenameValue] = useState("");
  const [tagsExpanded, setTagsExpanded] = useState(true);
  const [foldersExpanded, setFoldersExpanded] = useState(true);
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement | null>(null);

  const folderTree = useMemo(() => buildFolderTree(folders), [folders]);

  // Trigger inline root folder creation when requested from WelcomeScreen or CommandPalette
  useEffect(() => {
    if (newFolderRequestNonce > 0) {
      setFoldersExpanded(true);
      setCreatingParentId(null);
      setNewFolderName("");
    }
  }, [newFolderRequestNonce]);

  // Close footer overflow menu on outside click
  useEffect(() => {
    if (!menuOpen) return;
    const onPointerDown = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    window.addEventListener("mousedown", onPointerDown);
    return () => window.removeEventListener("mousedown", onPointerDown);
  }, [menuOpen]);

  const toggleExpand = (id: string) => {
    setExpandedFolders((prev) => ({ ...prev, [id]: !(prev[id] ?? true) }));
  };

  const handleCreateFolderSubmit = async () => {
    if (newFolderName.trim()) {
      await createFolder(newFolderName.trim(), creatingParentId ?? null);
    }
    setCreatingParentId(undefined);
    setNewFolderName("");
  };

  const handleRenameSubmit = async (id: string) => {
    if (renameValue.trim()) {
      await renameFolder(id, renameValue.trim());
    }
    setRenamingId(null);
    setRenameValue("");
  };

  const libraryItems: {
    id: LibraryView;
    label: string;
    icon: typeof Layers;
    count: number;
  }[] = [
    { id: "all", label: "All Snippets", icon: Layers, count: counts.all },
    { id: "favorites", label: "Favorites", icon: Star, count: counts.favorites },
    { id: "secrets", label: "Secrets", icon: KeyRound, count: counts.secrets },
    { id: "uncategorized", label: "Uncategorized", icon: Inbox, count: counts.uncategorized },
    { id: "trash", label: "Trash", icon: Trash2, count: counts.trash },
  ];

  const renderFolderNode = (node: FolderNode, depth = 0) => {
    const isSelected = activeFolderId === node.id;
    const hasChildren = node.children.length > 0;
    const isExpanded = expandedFolders[node.id] ?? true;
    const isRenaming = renamingId === node.id;

    return (
      <div key={node.id}>
        <div
          className={`pressable group flex items-center gap-1.5 rounded-md px-2 py-1.5 cursor-pointer ${
            isSelected
              ? "bg-[var(--bg-active)] text-[var(--text-primary)] font-medium"
              : "text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
          }`}
          style={{ paddingLeft: `${8 + depth * 14}px` }}
          onClick={() => {
            if (!isRenaming) setFolderFilter(node.id);
          }}
        >
          <button
            type="button"
            className={`w-4 h-4 flex items-center justify-center rounded hover:bg-[var(--border-hairline)] text-[var(--text-muted)] ui-transition ${
              hasChildren ? "opacity-100" : "opacity-0 pointer-events-none"
            }`}
            onClick={(e) => {
              e.stopPropagation();
              toggleExpand(node.id);
            }}
            aria-label={isExpanded ? "Collapse folder" : "Expand folder"}
          >
            <ChevronRight
              size={12}
              strokeWidth={1.5}
              className={`ui-transition ${isExpanded ? "rotate-90" : ""}`}
            />
          </button>

          {isSelected ? (
            <FolderOpen size={14} strokeWidth={1.5} className="shrink-0 text-[var(--accent)]" />
          ) : (
            <FolderIcon size={14} strokeWidth={1.5} className="shrink-0 text-[var(--text-muted)]" />
          )}

          {isRenaming ? (
            <input
              autoFocus
              value={renameValue}
              onChange={(e) => setRenameValue(e.target.value)}
              onBlur={() => handleRenameSubmit(node.id)}
              onKeyDown={(e) => {
                if (e.key === "Enter") handleRenameSubmit(node.id);
                if (e.key === "Escape") {
                  setRenamingId(null);
                  setRenameValue("");
                }
              }}
              onClick={(e) => e.stopPropagation()}
              className="flex-1 min-w-0 bg-[var(--bg-input)] text-[var(--text-primary)] text-[12.5px] px-1.5 py-0.5 rounded border border-[var(--accent)] outline-none"
            />
          ) : (
            <span className="flex-1 truncate text-[12.5px]">{node.name}</span>
          )}

          {!isRenaming && (
            <div className="flex items-center gap-0.5">
              <div className="hidden group-hover:flex items-center gap-0.5">
                <button
                  type="button"
                  title="New subfolder"
                  className="p-0.5 rounded hover:bg-[var(--border-hairline)] text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                  onClick={(e) => {
                    e.stopPropagation();
                    setExpandedFolders((p) => ({ ...p, [node.id]: true }));
                    setCreatingParentId(node.id);
                    setNewFolderName("");
                  }}
                >
                  <Plus size={12} strokeWidth={1.5} />
                </button>
                <button
                  type="button"
                  title="Rename folder"
                  className="p-0.5 rounded hover:bg-[var(--border-hairline)] text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                  onClick={(e) => {
                    e.stopPropagation();
                    setRenamingId(node.id);
                    setRenameValue(node.name);
                  }}
                >
                  <Pencil size={11} strokeWidth={1.5} />
                </button>
                <button
                  type="button"
                  title="Delete folder"
                  className="p-0.5 rounded hover:bg-[var(--danger-soft)] text-[var(--text-muted)] hover:text-[var(--danger)]"
                  onClick={(e) => {
                    e.stopPropagation();
                    deleteFolder(node.id);
                  }}
                >
                  <Trash2 size={11} strokeWidth={1.5} />
                </button>
              </div>
              {node.snippetCount > 0 && (
                <span className="group-hover:hidden text-[11px] tabular-nums text-[var(--text-muted)] pr-0.5">
                  {node.snippetCount}
                </span>
              )}
            </div>
          )}
        </div>

        {creatingParentId === node.id && (
          <div
            className="anim-popover-in flex items-center gap-1.5 py-1 pr-2"
            style={{ paddingLeft: `${24 + depth * 14}px` }}
          >
            <FolderIcon size={13} strokeWidth={1.5} className="text-[var(--accent)] shrink-0" />
            <input
              autoFocus
              placeholder="Subfolder name..."
              value={newFolderName}
              onChange={(e) => setNewFolderName(e.target.value)}
              onBlur={handleCreateFolderSubmit}
              onKeyDown={(e) => {
                if (e.key === "Enter") handleCreateFolderSubmit();
                if (e.key === "Escape") {
                  setCreatingParentId(undefined);
                  setNewFolderName("");
                }
              }}
              className="flex-1 min-w-0 bg-[var(--bg-input)] text-[var(--text-primary)] text-[12px] px-2 py-1 rounded border border-[var(--accent)] outline-none"
            />
          </div>
        )}

        {hasChildren && (
          <div className="collapse-grid" data-open={isExpanded}>
            <div className="collapse-inner">
              <div className="mt-0.5">
                {node.children.map((child) => renderFolderNode(child, depth + 1))}
              </div>
            </div>
          </div>
        )}
      </div>
    );
  };

  return (
    <aside
      style={{
        width: sidebarCollapsed ? 0 : `${widthPx}px`,
        transition: isResizingPane ? "none" : undefined,
      }}
      className={`sidebar-shell shrink-0 h-full overflow-hidden bg-[var(--bg-sidebar)] select-none ${
        sidebarCollapsed
          ? "opacity-0 border-r-0 pointer-events-none"
          : "opacity-100 border-r border-[var(--border-hairline)]"
      }`}
      aria-label="Sidebar navigation"
      aria-hidden={sidebarCollapsed}
    >
      <div
        style={{ width: `${Math.max(widthPx, 180)}px` }}
        className="h-full flex flex-col"
      >
        {/* App Header */}
        <div className="h-12 px-3 flex items-center justify-between border-b border-[var(--border-hairline)]">
          <div className="flex items-center gap-2 min-w-0">
            <AppLogo size={22} className="shrink-0 rounded-[6px] shadow-xs" />
            <span className="font-semibold text-[13.5px] tracking-[-0.02em] text-[var(--text-primary)] truncate">
              Snippetary
            </span>
          </div>
          <div className="flex items-center gap-0.5">
            <button
              type="button"
              onClick={() => void createSnippet()}
              title="New snippet (Ctrl+N)"
              className="pressable w-6 h-6 rounded-md flex items-center justify-center text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)]"
            >
              <Plus size={14.5} strokeWidth={1.6} />
            </button>
            <button
              type="button"
              onClick={toggleSidebar}
              title="Collapse sidebar (Ctrl+B)"
              className="pressable w-6 h-6 rounded-md flex items-center justify-center text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)]"
            >
              <PanelLeftClose size={13.5} strokeWidth={1.5} />
            </button>
          </div>
        </div>

        {/* Scrollable Navigation */}
        <div className="flex-1 overflow-y-auto px-2 py-3 space-y-5">
          {/* Library Section */}
          <div>
            <nav className="space-y-0.5">
              {libraryItems.map((item) => {
                const Icon = item.icon;
                const isSelected =
                  !activeFolderId && !activeTagId && activeView === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => void setView(item.id)}
                    className={`pressable w-full flex items-center gap-2.5 px-2.5 py-1.5 rounded-md text-[12.5px] ${
                      isSelected
                        ? "bg-[var(--bg-active)] text-[var(--text-primary)] font-medium"
                        : "text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
                    }`}
                  >
                    <Icon
                      size={14}
                      strokeWidth={1.5}
                      className={
                        isSelected
                          ? item.id === "favorites"
                            ? "text-[var(--warning)]"
                            : item.id === "secrets"
                              ? "text-[var(--warning)]"
                              : item.id === "trash"
                                ? "text-[var(--danger)]"
                                : "text-[var(--accent)]"
                          : "text-[var(--text-muted)]"
                      }
                    />
                    <span className="flex-1 text-left truncate">{item.label}</span>
                    {item.count > 0 && (
                      <span className="text-[11px] tabular-nums text-[var(--text-muted)]">
                        {item.count}
                      </span>
                    )}
                  </button>
                );
              })}
            </nav>
          </div>

          {/* Folders Section */}
          <div>
            <div className="px-2 mb-1 flex items-center justify-between">
              <button
                type="button"
                onClick={() => setFoldersExpanded((v) => !v)}
                className="flex items-center gap-1 text-[10.5px] font-medium uppercase tracking-[0.06em] text-[var(--text-muted)] hover:text-[var(--text-secondary)] ui-transition"
              >
                <ChevronRight
                  size={11}
                  strokeWidth={1.5}
                  className={`ui-transition ${foldersExpanded ? "rotate-90" : ""}`}
                />
                Folders
              </button>
              <button
                type="button"
                onClick={() => {
                  setFoldersExpanded(true);
                  setCreatingParentId(null);
                  setNewFolderName("");
                }}
                title="New folder"
                className="pressable w-5 h-5 rounded flex items-center justify-center text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)]"
              >
                <FolderPlus size={12.5} strokeWidth={1.5} />
              </button>
            </div>

            <div className="collapse-grid" data-open={foldersExpanded}>
              <div className="collapse-inner">
                <div className="space-y-0.5 pt-0.5">
                  {creatingParentId === null && (
                    <div className="anim-popover-in flex items-center gap-1.5 px-2 py-1">
                      <FolderIcon size={13} strokeWidth={1.5} className="text-[var(--accent)] shrink-0" />
                      <input
                        autoFocus
                        placeholder="Folder name..."
                        value={newFolderName}
                        onChange={(e) => setNewFolderName(e.target.value)}
                        onBlur={handleCreateFolderSubmit}
                        onKeyDown={(e) => {
                          if (e.key === "Enter") handleCreateFolderSubmit();
                          if (e.key === "Escape") {
                            setCreatingParentId(undefined);
                            setNewFolderName("");
                          }
                        }}
                        className="flex-1 min-w-0 bg-[var(--bg-input)] text-[var(--text-primary)] text-[12px] px-2 py-1 rounded border border-[var(--accent)] outline-none"
                      />
                    </div>
                  )}

                  {folderTree.length === 0 && creatingParentId === undefined ? (
                    <button
                      type="button"
                      onClick={() => {
                        setCreatingParentId(null);
                        setNewFolderName("");
                      }}
                      className="pressable w-full text-left px-2.5 py-1.5 rounded-md text-[11.5px] text-[var(--text-muted)] hover:text-[var(--text-secondary)] hover:bg-[var(--bg-hover)]"
                    >
                      + Create a folder
                    </button>
                  ) : (
                    folderTree.map((node) => renderFolderNode(node, 0))
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Tags Section (quiet when empty) */}
          {tags.length > 0 && (
            <div>
              <div className="px-2 mb-1 flex items-center justify-between">
                <button
                  type="button"
                  onClick={() => setTagsExpanded((v) => !v)}
                  className="flex items-center gap-1 text-[10.5px] font-medium uppercase tracking-[0.06em] text-[var(--text-muted)] hover:text-[var(--text-secondary)] ui-transition"
                >
                  <ChevronRight
                    size={11}
                    strokeWidth={1.5}
                    className={`ui-transition ${tagsExpanded ? "rotate-90" : ""}`}
                  />
                  Tags
                </button>
                <span className="text-[10.5px] tabular-nums text-[var(--text-muted)]">
                  {tags.length}
                </span>
              </div>

              <div className="collapse-grid" data-open={tagsExpanded}>
                <div className="collapse-inner">
                  <div className="space-y-0.5 pt-0.5">
                    {tags.map((tag) => {
                      const isSelected = activeTagId === tag.id;
                      return (
                        <div
                          key={tag.id}
                          onClick={() => void setTagFilter(isSelected ? null : tag.id)}
                          className={`pressable group flex items-center gap-2 px-2.5 py-1.5 rounded-md cursor-pointer ${
                            isSelected
                              ? "bg-[var(--bg-active)] text-[var(--text-primary)] font-medium"
                              : "text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
                          }`}
                        >
                          <span
                            className="w-2 h-2 rounded-full shrink-0"
                            style={{ backgroundColor: tag.color }}
                          />
                          <span className="flex-1 truncate text-[12.5px]">{tag.name}</span>
                          <span className="group-hover:hidden text-[11px] tabular-nums text-[var(--text-muted)]">
                            {tag.snippetCount}
                          </span>
                          <button
                            type="button"
                            title="Delete tag"
                            onClick={(e) => {
                              e.stopPropagation();
                              void deleteTag(tag.id);
                            }}
                            className="hidden group-hover:flex p-0.5 rounded hover:bg-[var(--danger-soft)] text-[var(--text-muted)] hover:text-[var(--danger)]"
                          >
                            <X size={11} strokeWidth={1.5} />
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Clean Minimal Footer */}
        <div className="px-2.5 py-2 border-t border-[var(--border-hairline)] flex items-center justify-between relative">
          <div className="flex items-center gap-1" ref={menuRef}>
            <button
              type="button"
              onClick={() => setQuickCaptureOpen(true)}
              title="Quick Capture (Alt+Shift+S)"
              className="pressable inline-flex items-center gap-1.5 h-7 px-2 rounded-md text-[11.5px] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)]"
            >
              <Zap size={13} strokeWidth={1.5} className="text-[var(--accent)]" />
              <span>Capture</span>
            </button>

            <button
              type="button"
              onClick={() => setMenuOpen((o) => !o)}
              title="Library & shortcuts"
              className="pressable w-7 h-7 rounded-md flex items-center justify-center text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)]"
            >
              <MoreHorizontal size={14.5} strokeWidth={1.5} />
            </button>

            {menuOpen && (
              <div className="anim-popover-in absolute left-2 bottom-11 w-48 rounded-lg menu-surface py-1 z-40">
                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    void exportLibrary();
                  }}
                  className="pressable w-full flex items-center gap-2 px-3 py-1.5 text-[12px] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)]"
                >
                  <Download size={13} strokeWidth={1.5} />
                  Export JSON Backup
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    void importLibrary();
                  }}
                  className="pressable w-full flex items-center gap-2 px-3 py-1.5 text-[12px] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)]"
                >
                  <Upload size={13} strokeWidth={1.5} />
                  Import JSON Backup
                </button>
                <div className="my-1 border-t border-[var(--border-hairline)]" />
                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    setShortcutsModalOpen(true);
                  }}
                  className="pressable w-full flex items-center justify-between px-3 py-1.5 text-[12px] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)]"
                >
                  <span className="inline-flex items-center gap-2">
                    <Keyboard size={13} strokeWidth={1.5} />
                    Shortcuts
                  </span>
                  <span className="kbd-cap">?</span>
                </button>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={toggleTheme}
            title={theme === "dark" ? "Switch to Light Mode" : "Switch to Dark Mode"}
            className="pressable w-7 h-7 rounded-md flex items-center justify-center text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)]"
          >
            {theme === "dark" ? (
              <Sun size={14} strokeWidth={1.5} />
            ) : (
              <Moon size={14} strokeWidth={1.5} />
            )}
          </button>
        </div>
      </div>
    </aside>
  );
}
