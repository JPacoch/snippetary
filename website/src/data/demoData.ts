export interface DemoFragment {
  id: string;
  label: string;
  language: string;
  code: string;
}

export interface DemoItem {
  id: string;
  title: string;
  folder: string;
  itemType: "snippet" | "secret";
  isFavorite: boolean;
  updatedAgo: string;
  tags: { name: string; color: string }[];
  notes: string;
  fragments: DemoFragment[];
}

export const DEMO_LANGUAGES = [
  { id: "typescript", label: "TypeScript", short: "TS", ext: "ts", color: "#3178C6" },
  { id: "tsx", label: "TypeScript JSX", short: "TSX", ext: "tsx", color: "#3178C6" },
  { id: "rust", label: "Rust", short: "RS", ext: "rs", color: "#DE6B48" },
  { id: "python", label: "Python", short: "PY", ext: "py", color: "#4B8BBE" },
  { id: "sql", label: "SQL", short: "SQL", ext: "sql", color: "#26B5CE" },
  { id: "go", label: "Go", short: "GO", ext: "go", color: "#00ADD8" },
  { id: "markdown", label: "Markdown", short: "MD", ext: "md", color: "#8E96A8" },
  { id: "ini", label: "INI / Env", short: "ENV", ext: "env", color: "#8A8F9E" },
  { id: "dockerfile", label: "Dockerfile", short: "DOCKER", ext: "dockerfile", color: "#2496ED" },
];

export function getDemoLang(id: string) {
  return DEMO_LANGUAGES.find((l) => l.id === id) ?? DEMO_LANGUAGES[0];
}

export function swapDemoExtension(filename: string, langId: string): string {
  if (langId === "dockerfile") return "Dockerfile";
  const lang = getDemoLang(langId);
  if (langId === "ini" && (filename === ".env" || filename.startsWith(".env."))) {
    return filename;
  }
  const trimmed = filename.trim();
  if (!trimmed || trimmed.toLowerCase() === "dockerfile") {
    return `snippet.${lang.ext}`;
  }
  if (trimmed.startsWith(".") && !trimmed.slice(1).includes(".")) {
    return langId === "ini" ? ".env" : `config.${lang.ext}`;
  }
  const dot = trimmed.lastIndexOf(".");
  if (dot > 0) {
    return `${trimmed.slice(0, dot)}.${lang.ext}`;
  }
  return `${trimmed}.${lang.ext}`;
}

export const INITIAL_DEMO_ITEMS: DemoItem[] = [
  {
    id: "debounce",
    title: "Debounced Search Hook",
    folder: "Frontend",
    itemType: "snippet",
    isFavorite: true,
    updatedAgo: "4m ago",
    tags: [
      { name: "react", color: "#5E6AD2" },
      { name: "typescript", color: "#26B5CE" },
    ],
    notes: "Delays rapid keystrokes before querying local SQLite FTS5. Clears pending timers automatically on unmount.",
    fragments: [
      {
        id: "f1",
        label: "useDebounce.ts",
        language: "typescript",
        code: `import { useEffect, useState } from "react";

export function useDebounce<T>(value: T, delayMs = 250): T {
  const [debounced, setDebounced] = useState<T>(value);

  useEffect(() => {
    const timer = window.setTimeout(() => setDebounced(value), delayMs);
    return () => window.clearTimeout(timer);
  }, [value, delayMs]);

  return debounced;
}`,
      },
      {
        id: "f2",
        label: "SearchBar.tsx",
        language: "tsx",
        code: `import { useEffect, useState } from "react";
import { useDebounce } from "./useDebounce";

export function SearchBar({ onSearch }: { onSearch: (q: string) => void }) {
  const [raw, setRaw] = useState("");
  const query = useDebounce(raw, 120);

  useEffect(() => {
    onSearch(query.trim());
  }, [query, onSearch]);

  return <input value={raw} onChange={(e) => setRaw(e.target.value)} />;
}`,
      },
      {
        id: "f3",
        label: "README.md",
        language: "markdown",
        code: `# useDebounce

Lightweight React 19 hook for smoothing rapid input updates.

- Default delay: 250ms
- Zero external dependencies
- Cleans up timers on unmount`,
      },
    ],
  },
  {
    id: "stripe-secret",
    title: "Production Stripe Keys",
    folder: "Infrastructure",
    itemType: "secret",
    isFavorite: true,
    updatedAgo: "22m ago",
    tags: [
      { name: "billing", color: "#F2C94C" },
      { name: "env", color: "#4CB782" },
    ],
    notes: "Rotated quarterly. Stored locally with values excluded from FTS5 search.",
    fragments: [
      {
        id: "s1",
        label: ".env.production",
        language: "ini",
        code: `BILLING_PUBLIC_KEY=demo_public_key_001
BILLING_SECRET_KEY=demo_secret_token_998
WEBHOOK_SIGNING_KEY=demo_webhook_sig_44d8`,
      },
    ],
  },
  {
    id: "fts5-rust",
    title: "SQLite FTS5 Prefix Query",
    folder: "Rust & SQL",
    itemType: "snippet",
    isFavorite: false,
    updatedAgo: "2h ago",
    tags: [
      { name: "rust", color: "#DE6B48" },
      { name: "sqlite", color: "#26B5CE" },
    ],
    notes: "Sanitizes user punctuation and converts search terms into prefix-matched FTS5 expressions.",
    fragments: [
      {
        id: "r1",
        label: "fts_query.rs",
        language: "rust",
        code: `pub fn build_fts_query(raw: &str) -> Option<String> {
    let tokens: Vec<String> = raw
        .split_whitespace()
        .filter(|t| !t.starts_with('#'))
        .map(|t| format!("\\"{}\\"*", t))
        .collect();

    if tokens.is_empty() {
        None
    } else {
        Some(tokens.join(" AND "))
    }
}`,
      },
    ],
  },
  {
    id: "folder-cte",
    title: "Recursive Folder Tree CTE",
    folder: "Rust & SQL",
    itemType: "snippet",
    isFavorite: false,
    updatedAgo: "Yesterday",
    tags: [
      { name: "sql", color: "#26B5CE" },
      { name: "sqlite", color: "#5E6AD2" },
    ],
    notes: "Returns nested subfolders at arbitrary depth in a single SQLite query.",
    fragments: [
      {
        id: "q1",
        label: "folder_tree.sql",
        language: "sql",
        code: `WITH RECURSIVE folder_tree AS (
  SELECT id, name, parent_id, 0 AS depth
  FROM folders
  WHERE parent_id IS NULL
  UNION ALL
  SELECT f.id, f.name, f.parent_id, ft.depth + 1
  FROM folders f
  INNER JOIN folder_tree ft ON f.parent_id = ft.id
)
SELECT id, name, depth FROM folder_tree;`,
      },
    ],
  },
];

export const REPO_URL = "https://github.com/JPacoch/snippetary";
export const RELEASES_URL = "https://github.com/JPacoch/snippetary/releases/latest";
