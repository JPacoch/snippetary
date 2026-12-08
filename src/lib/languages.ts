import type { Extension } from "@codemirror/state";
import { StreamLanguage } from "@codemirror/language";
import { javascript } from "@codemirror/lang-javascript";
import { python } from "@codemirror/lang-python";
import { rust } from "@codemirror/lang-rust";
import { go } from "@codemirror/lang-go";
import { java } from "@codemirror/lang-java";
import { cpp } from "@codemirror/lang-cpp";
import { sql } from "@codemirror/lang-sql";
import { html } from "@codemirror/lang-html";
import { css } from "@codemirror/lang-css";
import { json } from "@codemirror/lang-json";
import { markdown } from "@codemirror/lang-markdown";
import { yaml } from "@codemirror/lang-yaml";
import { xml } from "@codemirror/lang-xml";
import { php } from "@codemirror/lang-php";

import { shell } from "@codemirror/legacy-modes/mode/shell";
import { powerShell } from "@codemirror/legacy-modes/mode/powershell";
import { dockerFile } from "@codemirror/legacy-modes/mode/dockerfile";
import { toml } from "@codemirror/legacy-modes/mode/toml";
import { ruby } from "@codemirror/legacy-modes/mode/ruby";
import { swift } from "@codemirror/legacy-modes/mode/swift";
import { lua } from "@codemirror/legacy-modes/mode/lua";
import { perl } from "@codemirror/legacy-modes/mode/perl";
import { r } from "@codemirror/legacy-modes/mode/r";
import { haskell } from "@codemirror/legacy-modes/mode/haskell";
import { clojure } from "@codemirror/legacy-modes/mode/clojure";
import { erlang } from "@codemirror/legacy-modes/mode/erlang";
import { diff } from "@codemirror/legacy-modes/mode/diff";
import { csharp, kotlin, scala, dart } from "@codemirror/legacy-modes/mode/clike";
import { nginx } from "@codemirror/legacy-modes/mode/nginx";
import { properties } from "@codemirror/legacy-modes/mode/properties";

export interface LanguageDefinition {
  id: string;
  label: string;
  shortLabel: string;
  extensions: string[];
  color: string;
  getExtension: () => Extension;
}

export const LANGUAGES: LanguageDefinition[] = [
  {
    id: "typescript",
    label: "TypeScript",
    shortLabel: "TS",
    extensions: ["ts", "mts", "cts"],
    color: "#3178C6",
    getExtension: () => javascript({ typescript: true }),
  },
  {
    id: "tsx",
    label: "TypeScript JSX",
    shortLabel: "TSX",
    extensions: ["tsx"],
    color: "#3178C6",
    getExtension: () => javascript({ typescript: true, jsx: true }),
  },
  {
    id: "javascript",
    label: "JavaScript",
    shortLabel: "JS",
    extensions: ["js", "mjs", "cjs"],
    color: "#E8C547",
    getExtension: () => javascript(),
  },
  {
    id: "jsx",
    label: "JavaScript JSX",
    shortLabel: "JSX",
    extensions: ["jsx"],
    color: "#E8C547",
    getExtension: () => javascript({ jsx: true }),
  },
  {
    id: "rust",
    label: "Rust",
    shortLabel: "RS",
    extensions: ["rs"],
    color: "#DE6B48",
    getExtension: () => rust(),
  },
  {
    id: "python",
    label: "Python",
    shortLabel: "PY",
    extensions: ["py", "pyi"],
    color: "#4B8BBE",
    getExtension: () => python(),
  },
  {
    id: "go",
    label: "Go",
    shortLabel: "GO",
    extensions: ["go"],
    color: "#00ADD8",
    getExtension: () => go(),
  },
  {
    id: "sql",
    label: "SQL",
    shortLabel: "SQL",
    extensions: ["sql"],
    color: "#26B5CE",
    getExtension: () => sql(),
  },
  {
    id: "html",
    label: "HTML",
    shortLabel: "HTML",
    extensions: ["html", "htm"],
    color: "#E34F26",
    getExtension: () => html(),
  },
  {
    id: "css",
    label: "CSS",
    shortLabel: "CSS",
    extensions: ["css", "scss"],
    color: "#5E6AD2",
    getExtension: () => css(),
  },
  {
    id: "json",
    label: "JSON",
    shortLabel: "JSON",
    extensions: ["json", "jsonc"],
    color: "#A0A8B8",
    getExtension: () => json(),
  },
  {
    id: "markdown",
    label: "Markdown",
    shortLabel: "MD",
    extensions: ["md", "mdx"],
    color: "#8E96A8",
    getExtension: () => markdown(),
  },
  {
    id: "yaml",
    label: "YAML",
    shortLabel: "YAML",
    extensions: ["yml", "yaml"],
    color: "#CB4B6A",
    getExtension: () => yaml(),
  },
  {
    id: "toml",
    label: "TOML",
    shortLabel: "TOML",
    extensions: ["toml"],
    color: "#9C4121",
    getExtension: () => StreamLanguage.define(toml),
  },
  {
    id: "xml",
    label: "XML",
    shortLabel: "XML",
    extensions: ["xml", "svg"],
    color: "#E07A5F",
    getExtension: () => xml(),
  },
  {
    id: "bash",
    label: "Bash / Shell",
    shortLabel: "SH",
    extensions: ["sh", "bash", "zsh"],
    color: "#4CB782",
    getExtension: () => StreamLanguage.define(shell),
  },
  {
    id: "powershell",
    label: "PowerShell",
    shortLabel: "PS1",
    extensions: ["ps1", "psm1"],
    color: "#4E8FE3",
    getExtension: () => StreamLanguage.define(powerShell),
  },
  {
    id: "dockerfile",
    label: "Dockerfile",
    shortLabel: "DOCKER",
    extensions: ["dockerfile"],
    color: "#2496ED",
    getExtension: () => StreamLanguage.define(dockerFile),
  },
  {
    id: "c",
    label: "C",
    shortLabel: "C",
    extensions: ["c", "h"],
    color: "#6B8EBF",
    getExtension: () => cpp(),
  },
  {
    id: "cpp",
    label: "C++",
    shortLabel: "C++",
    extensions: ["cpp", "cc", "cxx", "hpp"],
    color: "#659AD2",
    getExtension: () => cpp(),
  },
  {
    id: "csharp",
    label: "C#",
    shortLabel: "C#",
    extensions: ["cs"],
    color: "#9B51E0",
    getExtension: () => StreamLanguage.define(csharp),
  },
  {
    id: "java",
    label: "Java",
    shortLabel: "JAVA",
    extensions: ["java"],
    color: "#E76F00",
    getExtension: () => java(),
  },
  {
    id: "kotlin",
    label: "Kotlin",
    shortLabel: "KT",
    extensions: ["kt", "kts"],
    color: "#7F52FF",
    getExtension: () => StreamLanguage.define(kotlin),
  },
  {
    id: "swift",
    label: "Swift",
    shortLabel: "SWIFT",
    extensions: ["swift"],
    color: "#F05138",
    getExtension: () => StreamLanguage.define(swift),
  },
  {
    id: "dart",
    label: "Dart",
    shortLabel: "DART",
    extensions: ["dart"],
    color: "#0175C2",
    getExtension: () => StreamLanguage.define(dart),
  },
  {
    id: "php",
    label: "PHP",
    shortLabel: "PHP",
    extensions: ["php"],
    color: "#777BB4",
    getExtension: () => php(),
  },
  {
    id: "ruby",
    label: "Ruby",
    shortLabel: "RB",
    extensions: ["rb"],
    color: "#CC342D",
    getExtension: () => StreamLanguage.define(ruby),
  },
  {
    id: "scala",
    label: "Scala",
    shortLabel: "SCALA",
    extensions: ["scala"],
    color: "#DC322F",
    getExtension: () => StreamLanguage.define(scala),
  },
  {
    id: "lua",
    label: "Lua",
    shortLabel: "LUA",
    extensions: ["lua"],
    color: "#5271FF",
    getExtension: () => StreamLanguage.define(lua),
  },
  {
    id: "perl",
    label: "Perl",
    shortLabel: "PL",
    extensions: ["pl", "pm"],
    color: "#39457E",
    getExtension: () => StreamLanguage.define(perl),
  },
  {
    id: "r",
    label: "R",
    shortLabel: "R",
    extensions: ["r"],
    color: "#276DC3",
    getExtension: () => StreamLanguage.define(r),
  },
  {
    id: "haskell",
    label: "Haskell",
    shortLabel: "HS",
    extensions: ["hs"],
    color: "#5E5086",
    getExtension: () => StreamLanguage.define(haskell),
  },
  {
    id: "clojure",
    label: "Clojure",
    shortLabel: "CLJ",
    extensions: ["clj", "cljs"],
    color: "#63B132",
    getExtension: () => StreamLanguage.define(clojure),
  },
  {
    id: "erlang",
    label: "Erlang",
    shortLabel: "ERL",
    extensions: ["erl"],
    color: "#A90533",
    getExtension: () => StreamLanguage.define(erlang),
  },
  {
    id: "nginx",
    label: "Nginx",
    shortLabel: "NGINX",
    extensions: ["conf"],
    color: "#009639",
    getExtension: () => StreamLanguage.define(nginx),
  },
  {
    id: "ini",
    label: "INI / Env",
    shortLabel: "ENV",
    extensions: ["ini", "env", "properties"],
    color: "#8A8F9E",
    getExtension: () => StreamLanguage.define(properties),
  },
  {
    id: "diff",
    label: "Diff / Patch",
    shortLabel: "DIFF",
    extensions: ["diff", "patch"],
    color: "#4CB782",
    getExtension: () => StreamLanguage.define(diff),
  },
  {
    id: "plaintext",
    label: "Plain Text",
    shortLabel: "TXT",
    extensions: ["txt"],
    color: "#8A8F9E",
    getExtension: () => [],
  },
];

const LANG_MAP = new Map<string, LanguageDefinition>(LANGUAGES.map((l) => [l.id, l]));

export function getLanguageDef(langId: string): LanguageDefinition {
  return LANG_MAP.get(langId.toLowerCase()) ?? LANG_MAP.get("plaintext")!;
}

export function getLanguageExtension(langId: string): Extension {
  return getLanguageDef(langId).getExtension();
}

export function detectLanguageFromFilename(filename: string): string | null {
  const lower = filename.trim().toLowerCase();
  if (!lower) return null;
  if (lower === "dockerfile" || lower.endsWith(".dockerfile")) return "dockerfile";
  if (lower === ".env" || lower.startsWith(".env.")) return "ini";
  const parts = lower.split(".");
  if (parts.length < 2) return null;
  const ext = parts[parts.length - 1];
  const found = LANGUAGES.find((lang) => lang.extensions.includes(ext));
  return found ? found.id : null;
}

export function getPrimaryExtension(langId: string): string {
  const def = getLanguageDef(langId);
  return def.extensions[0] ?? "txt";
}

export function getDefaultFilenameForLanguage(langId: string, stem = "snippet"): string {
  const normalized = langId.toLowerCase();
  if (normalized === "dockerfile") return "Dockerfile";
  const ext = getPrimaryExtension(normalized);
  return `${stem}.${ext}`;
}

export function replaceFilenameExtension(filename: string, langId: string): string {
  const normalized = langId.toLowerCase();
  const trimmed = filename.trim();

  if (normalized === "dockerfile") {
    return "Dockerfile";
  }

  const nextExt = getPrimaryExtension(normalized);

  if (!trimmed || trimmed.toLowerCase() === "dockerfile") {
    return `snippet.${nextExt}`;
  }

  // Handle dotfile like ".env"
  if (trimmed.startsWith(".") && !trimmed.slice(1).includes(".")) {
    return normalized === "ini" ? ".env" : `config.${nextExt}`;
  }

  const lastDot = trimmed.lastIndexOf(".");
  if (lastDot > 0) {
    const stem = trimmed.slice(0, lastDot);
    return `${stem}.${nextExt}`;
  }

  return `${trimmed}.${nextExt}`;
}
