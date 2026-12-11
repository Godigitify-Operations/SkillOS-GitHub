"use client";

import { useState, useEffect } from "react";
import {
  Play,
  RotateCcw,
  Maximize2,
  Minimize2,
  ChevronDown,
  Check,
  Terminal,
} from "lucide-react";
import { toast } from "sonner";
import { CodeEditor } from "@/components/shared/code-editor";
import {
  COMPILER_LANGUAGES,
  COMPILER_TEMPLATES,
  type CompilerLanguage,
} from "@/features/code-studio/data/compiler-templates";
import { cn } from "@/lib/utils";

interface CompilerEditorPanelProps {
  onRunCode: (code: string, language: CompilerLanguage) => void;
  isRunning?: boolean;
  initialLanguage?: CompilerLanguage;
  isConsoleCollapsed?: boolean;
  onExpandConsole?: () => void;
}

const DRAFT_KEY_PREFIX = "skillos-compiler-draft:";

function loadDraft(lang: CompilerLanguage): string {
  if (typeof window === "undefined") return COMPILER_TEMPLATES[lang];
  try {
    const saved = window.localStorage.getItem(`${DRAFT_KEY_PREFIX}${lang}`);
    return saved !== null ? saved : COMPILER_TEMPLATES[lang];
  } catch {
    return COMPILER_TEMPLATES[lang];
  }
}

export function CompilerEditorPanel({
  onRunCode,
  isRunning,
  initialLanguage = "python",
  isConsoleCollapsed,
  onExpandConsole,
}: CompilerEditorPanelProps) {
  const safeLang = COMPILER_LANGUAGES.some((l) => l.id === initialLanguage)
    ? initialLanguage
    : "python";
  const [selectedLang, setSelectedLang] = useState<CompilerLanguage>(safeLang);
  const [code, setCode] = useState<string>(() => COMPILER_TEMPLATES[safeLang]);
  const [langDropdownOpen, setLangDropdownOpen] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [savedDraft, setSavedDraft] = useState(false);

  useEffect(() => {
    const id = window.setTimeout(() => {
      setCode(loadDraft(selectedLang));
    }, 0);
    return () => window.clearTimeout(id);
  }, [selectedLang]);

  const activeLangConfig =
    COMPILER_LANGUAGES.find((l) => l.id === selectedLang) || COMPILER_LANGUAGES[0];

  const handleLanguageChange = (langId: CompilerLanguage) => {
    setSelectedLang(langId);
    setLangDropdownOpen(false);
    const targetLang = COMPILER_LANGUAGES.find((l) => l.id === langId);
    if (targetLang) {
      toast.info(`Language switched to ${targetLang.label}`, {
        description: `Loaded ${targetLang.file}`,
      });
    }
  };

  const handleSaveDraft = () => {
    try {
      window.localStorage.setItem(`${DRAFT_KEY_PREFIX}${selectedLang}`, code);
    } catch {
      // ignore storage quota errors
    }
    setSavedDraft(true);
    toast.success("Draft saved!", {
      description: `Saved ${activeLangConfig.file} to local browser storage.`,
    });
    setTimeout(() => setSavedDraft(false), 2000);
  };

  const handleResetCode = () => {
    const template = COMPILER_TEMPLATES[selectedLang] || "";
    setCode(template);
    try {
      window.localStorage.removeItem(`${DRAFT_KEY_PREFIX}${selectedLang}`);
    } catch {
      // ignore
    }
    toast.info("Editor reset to starter template");
  };

  return (
    <div
      className={cn(
        "flex flex-col overflow-hidden bg-studio-card",
        isFullscreen
          ? "fixed inset-4 z-50 rounded-2xl border border-studio-panel-border shadow-2xl"
          : "h-full min-h-0"
      )}
    >
      {/* Editor Control Bar */}
      <div className="flex h-11 shrink-0 items-center justify-between border-b border-studio-panel-border bg-studio-card-header px-3 sm:px-4">
        {/* Left: Language Selector + Actions */}
        <div className="flex items-center gap-2 sm:gap-2.5">
          {/* Language Selector Dropdown */}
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
              <div className="absolute left-0 top-full z-50 mt-1 w-40 rounded-lg border border-studio-control-border bg-studio-control p-1 shadow-2xl backdrop-blur-md">
                {COMPILER_LANGUAGES.map((lang) => {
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
                      {selectedLang === lang.id && (
                        <Check className="size-3 text-emerald-500" />
                      )}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          <span className="hidden md:inline-block text-[11px] font-mono text-slate-400">
            {activeLangConfig.file}
          </span>

          {/* Save Draft */}
          <button
            type="button"
            onClick={handleSaveDraft}
            className="hidden sm:inline-flex h-8 items-center justify-center rounded-md border border-studio-control-border bg-studio-control px-3 text-xs font-medium text-slate-200 hover:bg-studio-control-hover transition-colors cursor-pointer"
          >
            {savedDraft ? "Saved!" : "Save Draft"}
          </button>

          {/* Run Code */}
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

        {/* Right: Console Expand (if collapsed), Reset & Fullscreen */}
        <div className="flex items-center gap-1.5 sm:gap-2">
          {isConsoleCollapsed && onExpandConsole && (
            <button
              type="button"
              onClick={onExpandConsole}
              className="inline-flex h-8 items-center gap-1.5 rounded-md border border-studio-control-border bg-studio-control px-2.5 text-xs font-medium text-slate-200 hover:bg-studio-control-hover transition-colors cursor-pointer"
              title="Open Terminal"
            >
              <Terminal className="size-3.5 text-purple-300" />
              <span className="hidden sm:inline">Terminal</span>
            </button>
          )}

          <button
            type="button"
            onClick={handleResetCode}
            className="flex size-8 items-center justify-center rounded-md text-slate-400 hover:bg-studio-control-hover hover:text-slate-200 transition-colors cursor-pointer"
            title="Reset to default template"
            aria-label="Reset code"
          >
            <RotateCcw className="size-3.5" />
          </button>

          <button
            type="button"
            onClick={() => setIsFullscreen(!isFullscreen)}
            className="flex size-8 items-center justify-center rounded-md text-slate-400 hover:bg-studio-control-hover hover:text-slate-200 transition-colors cursor-pointer"
            title={isFullscreen ? "Exit Fullscreen" : "Fullscreen"}
            aria-label="Toggle fullscreen"
          >
            {isFullscreen ? (
              <Minimize2 className="size-4" />
            ) : (
              <Maximize2 className="size-4" />
            )}
          </button>
        </div>
      </div>

      {/* Monaco Editor Area */}
      <div className="relative flex-1 min-h-0 w-full h-full overflow-hidden bg-studio-card">
        <CodeEditor
          language={activeLangConfig.monacoLanguage}
          value={code}
          onChange={(value) => setCode(value || "")}
        />
      </div>
    </div>
  );
}
