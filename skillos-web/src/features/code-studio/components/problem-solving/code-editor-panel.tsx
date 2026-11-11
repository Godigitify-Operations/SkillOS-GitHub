"use client";

import { useState } from "react";
import Editor, { type Monaco } from "@monaco-editor/react";
import {
  Play,
  RotateCcw,
  Maximize2,
  Minimize2,
  ChevronDown,
  Plus,
  X,
  Check,
} from "lucide-react";
import { CODE_TEMPLATES } from "../../data/mock-problem-solving";
import type { SupportedLanguage } from "../../types/problem-solving";
import { cn } from "@/lib/utils";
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
export function CodeEditorPanel({ onRunCode, onSubmitCode, isRunning }: Props) {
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
    setTimeout(() => setSavedDraft(false), 2000);
  };

  const handleBeforeMount = (monaco: Monaco) => {
    monaco.editor.defineTheme("techlearns-dark", {
      base: "vs-dark",
      inherit: true,
      rules: [
        { token: "comment", foreground: "6B7280", fontStyle: "italic" },
        { token: "keyword", foreground: "A491FF", fontStyle: "bold" },
        { token: "identifier", foreground: "E2E8F0" },
        { token: "string", foreground: "34D399" },
        { token: "number", foreground: "F59E0B" },
      ],
      colors: {
        "editor.background": "#121025",
        "editor.foreground": "#E2E8F0",
        "editorLineNumber.foreground": "#514C77",
        "editorLineNumber.activeForeground": "#A491FF",
        "editor.lineHighlightBackground": "#16132D",
        "editorCursor.foreground": "#A491FF",
        "editor.selectionBackground": "#342C67",
        "editorGutter.background": "#121025",
      },
    });
  };

  return (
    <div
      className={cn(
        "flex flex-col overflow-hidden rounded-xl border border-[#211E3F] bg-[#121025] shadow-xl",
        isFullscreen ? "fixed inset-4 z-50 rounded-2xl" : "h-full min-h-0"
      )}
    >
      {/* 1. Editor Control Bar (#452:2024) */}
      <div className="flex h-11 shrink-0 items-center justify-between border-b border-[#211E3F] bg-[#16132D] px-3 sm:px-4">
        {/* Left: File Tabs */}
        <div className="flex items-center gap-2 overflow-x-auto">
          {/* Active File Tab (#452:2026) */}
          <div className="flex h-8 items-center gap-2 rounded-t-md border-t border-x border-[#2B2554] bg-[#1B1739] px-3 text-xs text-white">
            <activeLangConfig.Icon className="size-3.5 shrink-0" />
            <span className="font-mono text-xs">{activeLangConfig.file}</span>
            <button
              type="button"
              className="text-slate-400 hover:text-white transition-colors cursor-pointer"
              aria-label="Close tab"
            >
              <X className="size-3" />
            </button>
          </div>

          {/* Plus Add Tab */}
          <button
            type="button"
            className="flex size-7 items-center justify-center rounded text-slate-400 hover:bg-[#211C44] hover:text-slate-200 transition-colors cursor-pointer"
            aria-label="New file"
          >
            <Plus className="size-3.5" />
          </button>
        </div>

        {/* Right: Language Dropdown + Action Buttons (#452:2037) */}
        <div className="flex items-center gap-2 sm:gap-2.5">
          {/* Language Selector Dropdown (#452:2038) */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setLangDropdownOpen(!langDropdownOpen)}
              className="inline-flex h-8 items-center gap-2 rounded-md border border-[#2D275A] bg-[#1B1739] px-2.5 text-xs font-semibold text-[#E5E7EB] hover:bg-[#25204d] transition-colors cursor-pointer"
            >
              <activeLangConfig.Icon className="size-3.5 shrink-0" />
              <span className="text-xs">{activeLangConfig.label}</span>
              <ChevronDown className="size-3.5 text-slate-400" />
            </button>

            {langDropdownOpen && (
              <div className="absolute right-0 top-full z-50 mt-1 w-36 rounded-lg border border-[#2D275A] bg-[#1B1739] p-1 shadow-2xl backdrop-blur-md">
                {LANGUAGES.map((lang) => {
                  const LangIcon = lang.Icon;
                  return (
                    <button
                      key={lang.id}
                      type="button"
                      onClick={() => handleLanguageChange(lang.id)}
                      className="flex w-full items-center justify-between rounded px-2.5 py-1.5 text-left text-xs text-slate-200 hover:bg-[#2A2355] transition-colors cursor-pointer"
                    >
                      <div className="flex items-center gap-2">
                        <LangIcon className="size-3.5 shrink-0" />
                        <span className="text-xs">{lang.label}</span>
                      </div>
                      {selectedLang === lang.id && <Check className="size-3 text-[#22C55E]" />}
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
            className="hidden sm:inline-flex h-8 items-center justify-center rounded-md border border-[#3B3272] bg-[#211C43] px-3 text-xs font-medium text-[#E5E7EB] hover:bg-[#2c2656] transition-colors cursor-pointer"
          >
            {savedDraft ? "Saved!" : "Save to Draft"}
          </button>

          {/* Submit Button (#452:2051) */}
          <button
            type="button"
            onClick={() => onSubmitCode(code, selectedLang)}
            className="inline-flex h-8 items-center justify-center rounded-md border border-[#3B3272] bg-[#211C43] px-3.5 text-xs font-medium text-[#E5E7EB] hover:bg-[#2c2656] transition-colors cursor-pointer"
          >
            Submit
          </button>

          {/* Run Code Button (#452:2056) */}
          <button
            type="button"
            onClick={() => onRunCode(code, selectedLang)}
            disabled={isRunning}
            className="inline-flex h-8 items-center gap-2 rounded-md bg-[#6B42F6] px-3.5 text-xs font-semibold text-white shadow-[0px_1px_3px_rgba(107,66,246,0.4)] transition-all hover:bg-[#5935E4] active:scale-95 disabled:opacity-50 cursor-pointer"
          >
            <Play className="size-3 fill-white" />
            <span>{isRunning ? "Running..." : "Run Code"}</span>
          </button>

          {/* Reset Code */}
          <button
            type="button"
            onClick={() => setCode(CODE_TEMPLATES[selectedLang] || "")}
            className="hidden sm:flex size-8 items-center justify-center rounded-md text-slate-400 hover:bg-[#211C44] hover:text-slate-200 transition-colors cursor-pointer"
            title="Reset to default template"
            aria-label="Reset code"
          >
            <RotateCcw className="size-3.5" />
          </button>

          {/* Fullscreen Toggle (#452:2062) */}
          <button
            type="button"
            onClick={() => setIsFullscreen(!isFullscreen)}
            className="flex size-8 items-center justify-center rounded-md text-slate-400 hover:bg-[#211C44] hover:text-slate-200 transition-colors cursor-pointer"
            aria-label="Toggle fullscreen"
          >
            {isFullscreen ? <Minimize2 className="size-4" /> : <Maximize2 className="size-4" />}
          </button>
        </div>
      </div>

      {/* 2. Monaco Editor Area */}
      <div className="relative flex-1 min-h-0 w-full h-full overflow-hidden bg-[#121025]">
        <Editor
          height="100%"
          width="100%"
          language={MONACO_LANG_MAP[selectedLang]}
          theme="techlearns-dark"
          value={code}
          onChange={(value) => setCode(value || "")}
          beforeMount={handleBeforeMount}
          loading={
            <div className="flex size-full items-center justify-center bg-[#121025] text-xs text-slate-400">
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

