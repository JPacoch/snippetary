import type { Snippet } from "../types/snippet";

export function formatRelativeTime(isoDate: string): string {
  const date = new Date(isoDate);
  const now = Date.now();
  const diffSec = Math.max(0, Math.floor((now - date.getTime()) / 1000));

  if (diffSec < 45) return "just now";
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDay = Math.floor(diffHr / 24);
  if (diffDay === 1) return "Yesterday";
  if (diffDay < 7) return `${diffDay}d ago`;

  return date.toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
  });
}

export function snippetToMarkdown(snippet: Snippet): string {
  const lines: string[] = [];
  lines.push(`# ${snippet.title}`);
  lines.push("");

  if (snippet.tags.length > 0) {
    lines.push(`Tags: ${snippet.tags.map((t) => `#${t.name}`).join(" ")}`);
    lines.push("");
  }

  if (snippet.notes.trim()) {
    lines.push(snippet.notes.trim());
    lines.push("");
  }

  for (const frag of snippet.fragments) {
    lines.push(`## ${frag.label}`);
    lines.push("");
    lines.push(`\`\`\`${frag.language}`);
    lines.push(frag.code);
    lines.push("```");
    lines.push("");
  }

  return lines.join("\n");
}

export function sanitizeFilename(name: string): string {
  return (
    name
      .toLowerCase()
      .replace(/[^a-z0-9._-]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 64) || "snippet"
  );
}

export function triggerBrowserDownload(filename: string, content: string, mime = "text/plain;charset=utf-8") {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
