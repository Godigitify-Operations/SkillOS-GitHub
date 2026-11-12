"use client";

import { useState } from "react";
import Editor, { type Monaco } from "@monaco-editor/react";
import {
  Play,
  RotateCcw,
  Maximize2,
  Minimize2,
  ChevronDown,
  Check,
  Sparkles,
} from "lucide-react";
import { toast } from "sonner";
import { CODE_TEMPLATES } from "@/features/code-studio/data/mock-problem-solving";
import type { SupportedLanguage } from "@/features/code-studio/types/problem-solving";
import { cn } from "@/lib/utils";
import { THEME_COLORS } from "@/lib/theme-colors";
import {
  PythonIcon,
  JavaScriptIcon,
  TypeScriptIcon,
  CppIcon,
  JavaIcon,
} from "./language-icons";

interface Props {
  onRunCode: (code: string, language: SupportedLanguage) => void;
  onSubmitCode: (code: string, language: SupportedLanguage) => void;
  isRunning?: boolean;
  onToggleAIAssistant?: () => void;
  isAIAssistantOpen?: boolean;
}

const LANGUAGES: {
  id: SupportedLanguage;
  label: string;
  file: string;
  Icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: "python", label: "Python", file: "main.py", Icon: PythonIcon },
  { id: "javascript", label: "JavaScript", file: "solution.js", Icon: JavaScriptIcon },
  { id: "typescript", label: "TypeScript", file: "solution.ts", Icon: TypeScriptIcon },
  { id: "cpp", label: "C++", file: "solution.cpp", Icon: CppIcon },
  { id: "java", label: "Java", file: "Solution.java", Icon: JavaIcon },
];

const MONACO_LANG_MAP: Record<SupportedLanguage, string> = {
  python: "python",
  javascript: "javascript",
  typescript: "typescript",
  cpp: "cpp",
  java: "java",
};

/**
 * Code Editor Panel powered by Monaco Editor:
 * - Professional VS Code-grade editing experience with syntax highlighting & auto-complete
 * - Custom Techlearns Dark theme matching `#121025`
 * - Control Bar with Language Selector (Python, JS, TS, C++, Java) & official icons
 * - Save to Draft, Submit, Run Code, Reset, and Fullscreen toggle
 */
export function CodeEditorPanel({
  onRunCode,
  onSubmitCode,
  isRunning,
  onToggleAIAssistant,
  isAIAssistantOpen,
}: Props) {
  const [selectedLang, setSelectedLang] = useState<SupportedLanguage>("python");
  const [code, setCode] = useState(CODE_TEMPLATES.python);
  const [langDropdownOpen, setLangDropdownOpen] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [savedDraft, setSavedDraft] = useState(false);

  const activeLangConfig = LANGUAGES.find((l) => l.id === selectedLang) || LANGUAGES[0];

  const handleLanguageChange = (langId: SupportedLanguage) => {
    setSelectedLang(langId);
    setCode(CODE_TEMPLATES[langId] || "");
    setLangDropdownOpen(false);
  };

  const handleSaveDraft = () => {
    setSavedDraft(true);
    toast.info("Draft saved (Visual Demo: Local browser state)");
    setTimeout(() => setSavedDraft(false), 2000);
  };

  const handleBeforeMount = (monaco: Monaco) => {
    monaco.editor.defineTheme("techlearns-dark", {
      base: "vs-dark",
      inherit: true,
      rules: [
        { token: "comment", foreground: "6B7280", fontStyle: "italic" },
        { token: "keyword", foreground: THEME_COLORS.studio.accentPurple.replace("#", ""), fontStyle: "bold" },
        { token: "identifier", foreground: THEME_COLORS.studio.editorForeground.replace("#", "") },
        { token: "string", foreground: "34D399" },
        { token: "number", foreground: "F59E0B" },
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
  };

  return (
    <div
      className={cn(
        "flex flex-col overflow-hidden rounded-xl border border-studio-panel-border bg-studio-card shadow-xl",
        isFullscreen ? "fixed inset-4 z-50 rounded-2xl" : "h-full min-h-0"
      )}
    >
      {/* 1. Editor Control Bar (#452:2024) */}
      <div className="flex h-11 shrink-0 items-center justify-between border-b border-studio-panel-border bg-studio-card-header px-3 sm:px-4">
        {/* Left: Language Dropdown + Action Buttons */}
        <div className="flex items-center gap-2 sm:gap-2.5">
          {/* Language Selector Dropdown (#452:2038) */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setLangDropdownOpen(!langDropdownOpen)}
              className="inline-flex h-8 items-center gap-2 rounded-md border border-studio-control-border bg-studio-control px-2.5 text-xs font-semibold text-slate-200 hover:bg-studio-control-hover transition-colors cursor-pointer"
            >
              <activeLangConfig.Icon className="size-3.5 shrink-0" />
              <span className="text-xs">{activeLangConfig.label}</span>
              <ChevronDown className="size-3.5 text-slate-400" />
            </button>

            {langDropdownOpen && (
              <div className="absolute left-0 top-full z-50 mt-1 w-36 rounded-lg border border-studio-control-border bg-studio-control p-1 shadow-2xl backdrop-blur-md">
                {LANGUAGES.map((lang) => {
                  const LangIcon = lang.Icon;
                  return (
                    <button
                      key={lang.id}
                      type="button"
                      onClick={() => handleLanguageChange(lang.id)}
                      className="flex w-full items-center justify-between rounded px-2.5 py-1.5 text-left text-xs text-slate-200 hover:bg-studio-control-hover transition-colors cursor-pointer"
                    >
                      <div className="flex items-center gap-2">
                        <LangIcon className="size-3.5 shrink-0" />
                        <span className="text-xs">{lang.label}</span>
                      </div>
                      {selectedLang === lang.id && <Check className="size-3 text-emerald-500" />}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Save to Draft Button (#452:2046) */}
          <button
            type="button"
            onClick={handleSaveDraft}
            className="hidden sm:inline-flex h-8 items-center justify-center rounded-md border border-studio-control-border bg-studio-control px-3 text-xs font-medium text-slate-200 hover:bg-studio-control-hover transition-colors cursor-pointer"
          >
            {savedDraft ? "Saved!" : "Save to Draft"}
          </button>

          {/* Submit Button (#452:2051) */}
          <button
            type="button"
            onClick={() => onSubmitCode(code, selectedLang)}
            className="inline-flex h-8 items-center justify-center rounded-md border border-studio-control-border bg-studio-control px-3.5 text-xs font-medium text-slate-200 hover:bg-studio-control-hover transition-colors cursor-pointer"
          >
            Submit
          </button>

          {/* Run Code Button (#452:2056) */}
          <button
            type="button"
            onClick={() => onRunCode(code, selectedLang)}
            disabled={isRunning}
            className="inline-flex h-8 items-center gap-2 rounded-md bg-ai-accent px-3.5 text-xs font-semibold text-white shadow-[0px_1px_3px_rgba(107,66,246,0.4)] transition-all hover:bg-ai-accent-hover active:scale-95 disabled:opacity-50 cursor-pointer"
          >
            <Play className="size-3 fill-white" />
            <span>{isRunning ? "Running..." : "Run Code"}</span>
          </button>
        </div>

        {/* Right: AI Assistant, Reset Code & Fullscreen Toggle */}
        <div className="flex items-center gap-1.5 sm:gap-2">
          {/* AI Assistant Button */}
          {onToggleAIAssistant && (
            <button
              type="button"
              onClick={onToggleAIAssistant}
              className={cn(
                "inline-flex h-8 items-center gap-1.5 rounded-md border px-3 text-xs font-semibold transition-all cursor-pointer select-none font-plus-jakarta",
                isAIAssistantOpen
                  ? "border-ai-accent bg-ai-accent-hover text-white shadow-[0px_2px_8px_rgba(89,53,228,0.5)]"
                  : "border-studio-control-border bg-studio-control text-purple-200 hover:bg-studio-control-hover hover:text-white hover:border-ai-accent"
              )}
              title={isAIAssistantOpen ? "Close AI Assistant" : "Open AI Assistant"}
              aria-label="Toggle AI Assistant"
            >
              <Sparkles className="size-3.5 text-purple-300" />
              <span>AI Assistant</span>
            </button>
          )}

          <div className="h-4 w-px bg-studio-control-border hidden sm:block" />

          {/* Reset Code */}
          <button
            type="button"
            onClick={() => setCode(CODE_TEMPLATES[selectedLang] || "")}
            className="flex size-8 items-center justify-center rounded-md text-slate-400 hover:bg-studio-control-hover hover:text-slate-200 transition-colors cursor-pointer"
            title="Reset to default template"
            aria-label="Reset code"
          >
            <RotateCcw className="size-3.5" />
          </button>

          {/* Fullscreen Toggle (#452:2062) */}
          <button
            type="button"
            onClick={() => setIsFullscreen(!isFullscreen)}
            className="flex size-8 items-center justify-center rounded-md text-slate-400 hover:bg-studio-control-hover hover:text-slate-200 transition-colors cursor-pointer"
            title={isFullscreen ? "Exit Fullscreen" : "Fullscreen"}
            aria-label="Toggle fullscreen"
          >
            {isFullscreen ? <Minimize2 className="size-4" /> : <Maximize2 className="size-4" />}
          </button>
        </div>
      </div>

      {/* 2. Monaco Editor Area */}
      <div className="relative flex-1 min-h-0 w-full h-full overflow-hidden bg-studio-card">
        <Editor
          height="100%"
          width="100%"
          language={MONACO_LANG_MAP[selectedLang]}
          theme="techlearns-dark"
          value={code}
          onChange={(value) => setCode(value || "")}
          beforeMount={handleBeforeMount}
          loading={
            <div className="flex size-full items-center justify-center bg-studio-card text-xs text-slate-400">
              Loading Monaco Editor...
            </div>
          }
          options={{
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
            cursorBlinking: "smooth",
            smoothScrolling: true,
            padding: { top: 12, bottom: 12 },
          }}
        />
      </div>
    </div>
  );
}

