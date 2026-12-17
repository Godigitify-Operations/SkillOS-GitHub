import type { ReactNode } from "react";

const KEYWORDS = new Set([
  "def",
  "return",
  "if",
  "elif",
  "else",
  "for",
  "while",
  "in",
  "not",
  "and",
  "or",
  "import",
  "from",
  "as",
  "class",
  "try",
  "except",
  "finally",
  "with",
  "pass",
  "break",
  "continue",
  "True",
  "False",
  "None",
  "function",
  "const",
  "let",
  "var",
  "async",
  "await",
  "public",
  "private",
  "static",
  "void",
  "int",
  "long",
  "double",
  "bool",
  "boolean",
  "string",
  "String",
  "using",
  "namespace",
  "include",
  "struct",
]);

const TOKEN_REGEX =
  /(#.*$|\/\/.*$|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|\b\d+(?:\.\d+)?\b|\b[A-Za-z_][A-Za-z0-9_]*\b)/g;

/**
 * Lightweight syntax highlighter matching the Figma dark code editor palette
 * (`#A7B7FF` keywords, `#FBBF24` strings/numbers, `#64748B` comments).
 */
export function highlightCodeLine(line: string): ReactNode {
  if (!line) return " ";

  const parts: ReactNode[] = [];
  let lastIndex = 0;

  for (const match of line.matchAll(TOKEN_REGEX)) {
    const idx = match.index ?? 0;
    if (idx > lastIndex) {
      parts.push(line.slice(lastIndex, idx));
    }

    const token = match[0];
    if (token.startsWith("#") || token.startsWith("//")) {
      parts.push(
        <span key={`${idx}-c`} className="text-muted-foreground">
          {token}
        </span>,
      );
    } else if (token.startsWith('"') || token.startsWith("'") || /^\d/.test(token)) {
      parts.push(
        <span key={`${idx}-l`} className="text-amber-400">
          {token}
        </span>,
      );
    } else if (KEYWORDS.has(token)) {
      parts.push(
        <span key={`${idx}-k`} className="text-indigo-300">
          {token}
        </span>,
      );
    } else {
      parts.push(token);
    }

    lastIndex = idx + token.length;
  }

  if (lastIndex < line.length) {
    parts.push(line.slice(lastIndex));
  }

  return parts;
}
