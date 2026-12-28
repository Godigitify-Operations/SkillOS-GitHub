"use client";

import dynamic from "next/dynamic";
import type { EditorProps, Monaco, OnMount, BeforeMount } from "@monaco-editor/react";
import { THEME_COLORS } from "@/lib/theme-colors";
import { cn } from "@/lib/utils";

/**
 * Lazy-load Monaco Editor dynamically to prevent bundling multi-MB editor
 * into the main route modules and avoid SSR evaluation.
 */
const MonacoEditor = dynamic(() => import("@monaco-editor/react"), {
  ssr: false,
  loading: () => (
    <div className="flex size-full items-center justify-center bg-[#FAFAFA] text-xs text-slate-500">
      Loading Code Editor...
    </div>
  ),
});

const hexToToken = (hex: string) => hex.replace("#", "");

/**
 * Registers the unified "techlearns-dark" theme configured purely from design tokens
 * in `THEME_COLORS.studio`.
 */
export function defineTechlearnsTheme(monaco: Monaco) {
  monaco.editor.defineTheme("techlearns-dark", {
    base: "vs-dark",
    inherit: true,
    rules: [
      {
        token: "comment",
        foreground: hexToToken(THEME_COLORS.studio.editorComment),
        fontStyle: "italic",
      },
      {
        token: "keyword",
        foreground: hexToToken(THEME_COLORS.studio.accentPurple),
        fontStyle: "bold",
      },
      {
        token: "identifier",
        foreground: hexToToken(THEME_COLORS.studio.editorForeground),
      },
      {
        token: "string",
        foreground: hexToToken(THEME_COLORS.studio.editorString),
      },
      {
        token: "number",
        foreground: hexToToken(THEME_COLORS.studio.editorNumber),
      },
    ],
    colors: {
      "editor.background": THEME_COLORS.studio.card,
      "editor.foreground": THEME_COLORS.studio.editorForeground,
      "editorLineNumber.foreground": THEME_COLORS.studio.editorLineNumber,
      "editorLineNumber.activeForeground": THEME_COLORS.studio.accentPurple,
      "editor.lineHighlightBackground": THEME_COLORS.studio.cardHeader,
      "editorCursor.foreground": THEME_COLORS.studio.accentPurple,
      "editor.selectionBackground": THEME_COLORS.studio.editorSelectionAlt,
      "editorGutter.background": THEME_COLORS.studio.card,
    },
  });

  monaco.editor.defineTheme("skillos-light", {
    base: "vs",
    inherit: true,
    rules: [
      { token: "comment", foreground: "7B9188", fontStyle: "italic" },
      { token: "keyword", foreground: "0A4A3A", fontStyle: "bold" },
      { token: "identifier", foreground: "1C2421" },
      { token: "string", foreground: "B45309" },
      { token: "number", foreground: "0D9488" },
      { token: "type", foreground: "115E59" },
      { token: "delimiter", foreground: "4B5E56" },
      { token: "operator", foreground: "0F7A5F" },
    ],
    colors: {
      "editor.background": "#FFFFFF",
      "editor.foreground": "#1C2421",
      "editorGutter.background": "#F4F8F6",
      "editorLineNumber.foreground": "#8EA39A",
      "editorLineNumber.activeForeground": "#0F7A5F",
      "editor.lineHighlightBackground": "#EFF8F4",
      "editor.lineHighlightBorder": "#00000000",
      "editorCursor.foreground": "#0F7A5F",
      "editor.selectionBackground": "#D3EBE3",
      "editor.inactiveSelectionBackground": "#E6F4EF",
      "editorIndentGuide.background": "#E6EFEA",
      "editorIndentGuide.activeBackground": "#B8D8CA",
    },
  });
}

const DEFAULT_EDITOR_OPTIONS: EditorProps["options"] = {
  fontSize: 13,
  fontFamily: "var(--font-mono), 'Fira Code', 'Cascadia Code', Consolas, monospace",
  lineNumbers: "on",
  glyphMargin: false,
  folding: true,
  lineDecorationsWidth: 8,
  lineNumbersMinChars: 3,
  minimap: { enabled: false },
  scrollBeyondLastLine: false,
  automaticLayout: true,
  tabSize: 4,
  renderLineHighlight: "all",
  overviewRulerBorder: false,
  overviewRulerLanes: 0,
  hideCursorInOverviewRuler: true,
  cursorBlinking: "smooth",
  smoothScrolling: true,
  padding: { top: 12, bottom: 12 },
};

export interface CodeEditorProps {
  value?: string;
  onChange?: (value: string | undefined) => void;
  language?: string;
  theme?: string;
  height?: string | number;
  width?: string | number;
  options?: EditorProps["options"];
  className?: string;
  loading?: React.ReactNode;
  onMount?: OnMount;
  beforeMount?: BeforeMount;
}

/**
 * Shared Monaco Code Editor component:
 * - Loaded dynamically via next/dynamic with ssr: false
 * - Owns the single "techlearns-dark" theme configured from THEME_COLORS tokens
 * - Exposes standard value, onChange, language, and options props
 */
export function CodeEditor({
  value,
  onChange,
  language = "python",
  theme = "techlearns-dark",
  height = "100%",
  width = "100%",
  options,
  className,
  loading,
  onMount,
  beforeMount,
}: CodeEditorProps) {
  const handleBeforeMount: BeforeMount = (monaco) => {
    defineTechlearnsTheme(monaco);
    beforeMount?.(monaco);
  };

  const mergedOptions: EditorProps["options"] = {
    ...DEFAULT_EDITOR_OPTIONS,
    ...options,
  };

  return (
    <div className={cn("size-full min-h-0 min-w-0 overflow-hidden", className)}>
      <MonacoEditor
        height={height}
        width={width}
        language={language}
        theme={theme}
        value={value}
        onChange={onChange}
        beforeMount={handleBeforeMount}
        onMount={onMount}
        options={mergedOptions}
        loading={
          loading ?? (
            <div
              className={cn(
                "flex size-full items-center justify-center text-xs",
                theme === "skillos-light" || theme === "vs"
                  ? "bg-white text-slate-500"
                  : "bg-studio-card text-slate-400",
              )}
            >
              Loading Code Editor...
            </div>
          )
        }
      />
    </div>
  );
}

