use crate::db::Database;
use crate::models::{CreateSnippetInput, FolderMutation, FragmentInput};

pub fn seed_if_empty(db: &Database) -> Result<bool, crate::db::DbError> {
    let counts = db.get_library_counts()?;
    let folders = db.list_folders()?;
    if counts.all > 0 || counts.trash > 0 || !folders.is_empty() {
        return Ok(false);
    }

    // Create hierarchical folders
    let frontend = db.manage_folders(FolderMutation {
        action: "create".into(),
        id: None,
        name: Some("Frontend".into()),
        parent_id: None,
        icon: Some("layout".into()),
        sort_order: Some(0),
    })?;
    let frontend_id = frontend.map(|f| f.id);

    let react_folder = db.manage_folders(FolderMutation {
        action: "create".into(),
        id: None,
        name: Some("React Hooks".into()),
        parent_id: Some(frontend_id.clone()),
        icon: Some("code".into()),
        sort_order: Some(0),
    })?;
    let react_folder_id = react_folder.map(|f| f.id);

    let rust_folder = db.manage_folders(FolderMutation {
        action: "create".into(),
        id: None,
        name: Some("Rust & Systems".into()),
        parent_id: None,
        icon: Some("cpu".into()),
        sort_order: Some(1),
    })?;
    let rust_folder_id = rust_folder.map(|f| f.id);

    let sql_folder = db.manage_folders(FolderMutation {
        action: "create".into(),
        id: None,
        name: Some("SQL & Data".into()),
        parent_id: None,
        icon: Some("database".into()),
        sort_order: Some(2),
    })?;
    let sql_folder_id = sql_folder.map(|f| f.id);

    let devops_folder = db.manage_folders(FolderMutation {
        action: "create".into(),
        id: None,
        name: Some("DevOps & CLI".into()),
        parent_id: None,
        icon: Some("terminal".into()),
        sort_order: Some(3),
    })?;
    let devops_folder_id = devops_folder.map(|f| f.id);

    // Seed multi-fragment snippets
    db.create_snippet(CreateSnippetInput {
        folder_id: react_folder_id.clone(),
        title: "Debounced Search Hook + Command Input".into(),
        notes: "## Usage Notes\n\nAvoids excessive re-renders and IPC calls during rapid typing.\n\n- **Delay:** `300ms` default works well for auto-save and remote queries.\n- **Cleanup:** Always clears pending timers on unmount.\n\n> Combine with `AbortController` when wrapping `fetch` calls.".into(),
        item_type: "snippet".into(),
        is_favorite: true,
        fragments: vec![
            FragmentInput {
                id: None,
                label: "useDebounce.ts".into(),
                language: "typescript".into(),
                code: "import { useEffect, useState } from \"react\";\n\nexport function useDebounce<T>(value: T, delayMs = 300): T {\n  const [debounced, setDebounced] = useState<T>(value);\n\n  useEffect(() => {\n    const timer = window.setTimeout(() => setDebounced(value), delayMs);\n    return () => window.clearTimeout(timer);\n  }, [value, delayMs]);\n\n  return debounced;\n}\n".into(),
                sort_order: Some(0),
            },
            FragmentInput {
                id: None,
                label: "SearchBar.tsx".into(),
                language: "tsx".into(),
                code: "import { useEffect, useState } from \"react\";\nimport { useDebounce } from \"./useDebounce\";\n\ninterface Props {\n  onSearch: (query: string) => void;\n}\n\nexport function SearchBar({ onSearch }: Props) {\n  const [raw, setRaw] = useState(\"\");\n  const query = useDebounce(raw, 200);\n\n  useEffect(() => {\n    onSearch(query.trim());\n  }, [query, onSearch]);\n\n  return (\n    <input\n      value={raw}\n      onChange={(e) => setRaw(e.target.value)}\n      placeholder=\"Search snippets...\"\n    />\n  );\n}\n".into(),
                sort_order: Some(1),
            },
        ],
        tag_names: vec!["react".into(), "typescript".into(), "hooks".into()],
    })?;

    db.create_snippet(CreateSnippetInput {
        folder_id: rust_folder_id.clone(),
        title: "SQLite FTS5 Prefix Query Builder".into(),
        notes: "## FTS5 Search Pattern\n\nSanitizes user input so special punctuation never causes an FTS5 syntax error, while appending `*` to each token for instant prefix matching.\n\n```text\n\"useDeb\" -> \"useDeb\"*\n```".into(),
        item_type: "snippet".into(),
        is_favorite: true,
        fragments: vec![
            FragmentInput {
                id: None,
                label: "fts_query.rs".into(),
                language: "rust".into(),
                code: "pub fn build_fts_query(raw: &str) -> Option<String> {\n    let tokens: Vec<String> = raw\n        .split_whitespace()\n        .filter(|t| !t.starts_with('#'))\n        .map(|token| {\n            let cleaned: String = token\n                .chars()\n                .filter(|c| c.is_alphanumeric() || matches!(c, '_' | '-' | '.'))\n                .collect();\n            cleaned\n        })\n        .filter(|t| !t.is_empty())\n        .map(|t| format!(\"\\\"{}\\\"*\", t))\n        .collect();\n\n    if tokens.is_empty() {\n        None\n    } else {\n        Some(tokens.join(\" AND \"))\n    }\n}\n".into(),
                sort_order: Some(0),
            },
        ],
        tag_names: vec!["rust".into(), "sqlite".into(), "search".into()],
    })?;

    db.create_snippet(CreateSnippetInput {
        folder_id: frontend_id.clone(),
        title: "Glassmorphic Command Modal Surface".into(),
        notes: "Subtle hairline borders and `backdrop-filter` matching Linear / macOS translucent overlays.".into(),
        item_type: "snippet".into(),
        is_favorite: false,
        fragments: vec![
            FragmentInput {
                id: None,
                label: "modal.css".into(),
                language: "css".into(),
                code: ".command-surface {\n  background: rgba(20, 21, 26, 0.86);\n  backdrop-filter: blur(20px) saturate(140%);\n  border: 1px solid rgba(255, 255, 255, 0.08);\n  box-shadow:\n    0 24px 64px -12px rgba(0, 0, 0, 0.65),\n    0 0 0 1px rgba(255, 255, 255, 0.04) inset;\n  border-radius: 12px;\n}\n".into(),
                sort_order: Some(0),
            },
            FragmentInput {
                id: None,
                label: "Modal.tsx".into(),
                language: "tsx".into(),
                code: "import type { ReactNode } from \"react\";\n\nexport function CommandModal({ children }: { children: ReactNode }) {\n  return (\n    <div className=\"fixed inset-0 z-50 flex items-start justify-center pt-[14vh] bg-black/50\">\n      <div className=\"command-surface w-full max-w-xl overflow-hidden\">\n        {children}\n      </div>\n    </div>\n  );\n}\n".into(),
                sort_order: Some(1),
            },
        ],
        tag_names: vec!["css".into(), "ui".into(), "design-system".into()],
    })?;

    db.create_snippet(CreateSnippetInput {
        folder_id: sql_folder_id.clone(),
        title: "Recursive Folder Tree CTE".into(),
        notes: "Traverses arbitrarily nested folder hierarchies in a single SQLite/PostgreSQL query with depth and materialized path.".into(),
        item_type: "snippet".into(),
        is_favorite: false,
        fragments: vec![
            FragmentInput {
                id: None,
                label: "folder_tree.sql".into(),
                language: "sql".into(),
                code: "WITH RECURSIVE folder_tree AS (\n  SELECT id, name, parent_id, 0 AS depth, name AS path\n  FROM folders\n  WHERE parent_id IS NULL\n\n  UNION ALL\n\n  SELECT f.id, f.name, f.parent_id, ft.depth + 1, ft.path || ' / ' || f.name\n  FROM folders f\n  INNER JOIN folder_tree ft ON f.parent_id = ft.id\n)\nSELECT id, name, depth, path\nFROM folder_tree\nORDER BY path ASC;\n".into(),
                sort_order: Some(0),
            },
        ],
        tag_names: vec!["sql".into(), "sqlite".into(), "cte".into()],
    })?;

    db.create_snippet(CreateSnippetInput {
        folder_id: devops_folder_id.clone(),
        title: "Git Interactive Cleanup & Worktree Helper".into(),
        notes: "Handy shell helpers to prune merged local branches safely and inspect active git worktrees.".into(),
        item_type: "snippet".into(),
        is_favorite: false,
        fragments: vec![
            FragmentInput {
                id: None,
                label: "cleanup.sh".into(),
                language: "bash".into(),
                code: "#!/usr/bin/env bash\nset -euo pipefail\n\n# Delete local branches already merged into main\ngit fetch --prune\ngit branch --merged main \\\n  | grep -vE '(^\\*|main|master|develop)' \\\n  | xargs -r git branch -d\n\necho \"Active worktrees:\"\ngit worktree list\n".into(),
                sort_order: Some(0),
            },
        ],
        tag_names: vec!["bash".into(), "git".into(), "cli".into()],
    })?;

    db.create_snippet(CreateSnippetInput {
        folder_id: None,
        title: "Zero-Dependency Exponential Backoff".into(),
        notes: "Quick utility for resilient retries with full jitter.".into(),
        item_type: "snippet".into(),
        is_favorite: false,
        fragments: vec![
            FragmentInput {
                id: None,
                label: "retry.py".into(),
                language: "python".into(),
                code: "import random\nimport time\nfrom typing import Callable, TypeVar\n\nT = TypeVar(\"T\")\n\ndef with_backoff(fn: Callable[[], T], retries: int = 4, base_delay: float = 0.25) -> T:\n    for attempt in range(retries):\n        try:\n            return fn()\n        except Exception:\n            if attempt == retries - 1:\n                raise\n            cap = base_delay * (2 ** attempt)\n            time.sleep(random.uniform(0, cap))\n    raise RuntimeError(\"Unreachable\")\n".into(),
                sort_order: Some(0),
            },
        ],
        tag_names: vec!["python".into(), "resilience".into()],
    })?;

    Ok(true)
}
