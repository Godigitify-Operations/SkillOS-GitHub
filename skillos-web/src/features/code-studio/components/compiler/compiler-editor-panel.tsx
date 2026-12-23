"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import {
  Play,
  RotateCcw,
  Maximize2,
  Minimize2,
  Check,
  Terminal,
  Settings,
  Loader2,
  Copy,
  Download,
} from "lucide-react";
import type { OnMount } from "@monaco-editor/react";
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
  theme?: "light" | "dark";
  onThemeChange?: (theme: "light" | "dark") => void;
}

type FontFamilyKey = "menlo" | "fira" | "jetbrains" | "consolas";

interface EditorSettings {
  fontFamily: FontFamilyKey;
  fontSize: number;
  lineHeight: number;
  tabSize: 2 | 4;
  wordWrap: boolean;
  minimap: boolean;
  lineNumbers: boolean;
}

const FONT_FAMILIES: { key: FontFamilyKey; label: string; css: string }[] = [
  { key: "menlo", label: "Menlo", css: "Menlo, Monaco, 'Courier New', monospace" },
  { key: "fira", label: "Fira Code", css: "'Fira Code', Menlo, monospace" },
  { key: "jetbrains", label: "JetBrains", css: "'JetBrains Mono', Menlo, monospace" },
  { key: "consolas", label: "Consolas", css: "Consolas, Menlo, monospace" },
];

const DEFAULT_SETTINGS: EditorSettings = {
  fontFamily: "menlo",
  fontSize: 13,
  lineHeight: 1.5,
  tabSize: 4,
  wordWrap: false,
  minimap: false,
  lineNumbers: true,
};

const DRAFT_KEY_PREFIX = "skillos-compiler-draft:";
const SETTINGS_KEY = "skillos-compiler-settings";
const FONT_SIZES = [12, 13, 14, 15, 16, 18] as const;
const LINE_HEIGHTS = [1.2, 1.4, 1.5, 1.6, 1.8, 2.0] as const;

function loadDraft(lang: CompilerLanguage): string {
  if (typeof window === "undefined") return COMPILER_TEMPLATES[lang];
  try {
    const saved = window.localStorage.getItem(`${DRAFT_KEY_PREFIX}${lang}`);
    return saved !== null ? saved : COMPILER_TEMPLATES[lang];
  } catch {
    return COMPILER_TEMPLATES[lang];
  }
}

function loadSettings(): EditorSettings {
  if (typeof window === "undefined") return DEFAULT_SETTINGS;
  try {
    const raw = window.localStorage.getItem(SETTINGS_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    return { ...DEFAULT_SETTINGS, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

function CaretDownIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 12 8"
      fill="currentColor"
      aria-hidden="true"
      className={cn("size-2.5 shrink-0", className)}
    >
      <path d="M6 8L0 0h12L6 8z" />
    </svg>
  );
}

export function CompilerEditorPanel({
  onRunCode,
  isRunning,
  initialLanguage = "python",
  isConsoleCollapsed,
  onExpandConsole,
  theme = "light",
  onThemeChange,
}: CompilerEditorPanelProps) {
  const isDark = theme === "dark";
  const safeLang = COMPILER_LANGUAGES.some((l) => l.id === initialLanguage)
    ? initialLanguage
    : "python";
  const [selectedLang, setSelectedLang] = useState<CompilerLanguage>(safeLang);
  const [code, setCode] = useState<string>(() => COMPILER_TEMPLATES[safeLang]);
  const [savedSnapshot, setSavedSnapshot] = useState<string>(() => COMPILER_TEMPLATES[safeLang]);
  const [langDropdownOpen, setLangDropdownOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [settings, setSettings] = useState<EditorSettings>(DEFAULT_SETTINGS);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isSavingDraft, setIsSavingDraft] = useState(false);
  const [savedDraft, setSavedDraft] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);
  const [cursorPos, setCursorPos] = useState({ line: 1, col: 1, selected: 0 });

  const langDropdownRef = useRef<HTMLDivElement>(null);
  const settingsRef = useRef<HTMLDivElement>(null);
  const codeRef = useRef(code);
  const langRef = useRef(selectedLang);
  const onRunCodeRef = useRef(onRunCode);

  useEffect(() => {
    codeRef.current = code;
    langRef.current = selectedLang;
    onRunCodeRef.current = onRunCode;
  }, [code, selectedLang, onRunCode]);

  useEffect(() => {
    const id = window.setTimeout(() => {
      const loaded = loadDraft(selectedLang);
      setCode(loaded);
      setSavedSnapshot(loaded);
    }, 0);
    return () => window.clearTimeout(id);
  }, [selectedLang]);

  useEffect(() => {
    const id = window.setTimeout(() => {
      setSettings(loadSettings());
    }, 0);
    return () => window.clearTimeout(id);
  }, []);

  useEffect(() => {
    if (!langDropdownOpen && !settingsOpen) return;
    const handleClickOutside = (e: MouseEvent) => {
      const target = e.target as Node;
      if (langDropdownOpen && langDropdownRef.current && !langDropdownRef.current.contains(target)) {
        setLangDropdownOpen(false);
      }
      if (settingsOpen && settingsRef.current && !settingsRef.current.contains(target)) {
        setSettingsOpen(false);
      }
    };
    window.addEventListener("mousedown", handleClickOutside);
    return () => window.removeEventListener("mousedown", handleClickOutside);
  }, [langDropdownOpen, settingsOpen]);

  const updateSettings = (patch: Partial<EditorSettings>) => {
    setSettings((prev) => {
      const next = { ...prev, ...patch };
      try {
        window.localStorage.setItem(SETTINGS_KEY, JSON.stringify(next));
      } catch {
        // ignore storage quota errors
      }
      return next;
    });
  };

  const resetSettings = () => {
    setSettings(DEFAULT_SETTINGS);
    onThemeChange?.("light");
    try {
      window.localStorage.removeItem(SETTINGS_KEY);
    } catch {
      // ignore
    }
    toast.info("Editor settings reset to default");
  };

  const activeLangConfig =
    COMPILER_LANGUAGES.find((l) => l.id === selectedLang) || COMPILER_LANGUAGES[0];
  const activeFont =
    FONT_FAMILIES.find((f) => f.key === settings.fontFamily) || FONT_FAMILIES[0];
  const isDirty = code !== savedSnapshot;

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

  const handleSaveDraft = useCallback(() => {
    if (isSavingDraft) return;
    const currentCode = codeRef.current;
    const currentLang = langRef.current;
    const fileConfig =
      COMPILER_LANGUAGES.find((l) => l.id === currentLang) || COMPILER_LANGUAGES[0];
    setIsSavingDraft(true);
    try {
      window.localStorage.setItem(`${DRAFT_KEY_PREFIX}${currentLang}`, currentCode);
    } catch {
      // ignore storage quota errors
    }
    window.setTimeout(() => {
      setSavedSnapshot(currentCode);
      setIsSavingDraft(false);
      setSavedDraft(true);
      toast.success("Draft saved!", {
        description: `Saved ${fileConfig.file} to local browser storage.`,
      });
      window.setTimeout(() => setSavedDraft(false), 2000);
    }, 250);
  }, [isSavingDraft]);

  // Global keyboard shortcuts: Ctrl/Cmd+Enter (Run), Ctrl/Cmd+S (Save), Esc (Exit fullscreen)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
        e.preventDefault();
        if (!isRunning) {
          onRunCodeRef.current(codeRef.current, langRef.current);
        }
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "s") {
        e.preventDefault();
        handleSaveDraft();
      } else if (e.key === "Escape" && isFullscreen) {
        setIsFullscreen(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isRunning, isFullscreen, handleSaveDraft]);

  const handleCopyCode = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopiedCode(true);
      toast.success("Code copied to clipboard");
      window.setTimeout(() => setCopiedCode(false), 1800);
    } catch {
      toast.error("Failed to copy code");
    }
  };

  const handleDownloadCode = () => {
    const blob = new Blob([code], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = activeLangConfig.file;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  const handleResetCode = () => {
    const template = COMPILER_TEMPLATES[selectedLang] || "";
    setCode(template);
    setSavedSnapshot(template);
    try {
      window.localStorage.removeItem(`${DRAFT_KEY_PREFIX}${selectedLang}`);
    } catch {
      // ignore
    }
    toast.info("Editor reset to starter template");
  };

  const handleEditorMount: OnMount = (editor) => {
    const updateCursor = () => {
      const pos = editor.getPosition();
      const sel = editor.getSelection();
      const model = editor.getModel();
      const selectedLength =
        sel && model && !sel.isEmpty() ? model.getValueInRange(sel).length : 0;
      setCursorPos({
        line: pos?.lineNumber ?? 1,
        col: pos?.column ?? 1,
        selected: selectedLength,
      });
    };
    editor.onDidChangeCursorPosition(updateCursor);
    editor.onDidChangeCursorSelection(updateCursor);
    updateCursor();
  };

  const iconBtnCls = isDark
    ? "flex size-8 items-center justify-center rounded-md text-slate-400 hover:bg-studio-control-hover hover:text-slate-200 transition-colors cursor-pointer"
    : "flex size-8 items-center justify-center rounded-md text-slate-500 hover:bg-slate-200/70 hover:text-slate-900 transition-colors cursor-pointer";

  const inactiveOptionBtnCls = isDark
    ? "bg-studio-control text-slate-300 hover:bg-studio-control-hover"
    : "bg-slate-100 text-slate-700 hover:bg-slate-200";

  return (
    <div
      className={cn(
        "flex flex-col overflow-hidden",
        isDark ? "bg-studio-card" : "bg-white",
        isFullscreen
          ? cn(
            "fixed inset-4 z-50 rounded-2xl border shadow-2xl",
            isDark ? "border-studio-panel-border" : "border-slate-200"
          )
          : "h-full min-h-0"
      )}
    >
      {/* Editor Control Bar */}
      <div
        className={cn(
          "flex h-12 shrink-0 items-center justify-between border-b px-3 sm:px-4",
          isDark
            ? "border-studio-panel-border bg-studio-card-header"
            : "border-slate-200 bg-[#F8FAFC]"
        )}
      >
        {/* Left: Language Selector + Actions */}
        <div className="flex items-center gap-2 sm:gap-2.5">
          {/* Language Selector Dropdown */}
          <div ref={langDropdownRef} className="relative">
            <button
              type="button"
              onClick={() => setLangDropdownOpen((o) => !o)}
              className={cn(
                "inline-flex h-8 items-center gap-2 rounded-full border px-3.5 text-xs font-semibold transition-colors cursor-pointer",
                isDark
                  ? "border-studio-control-border bg-studio-control text-slate-200 hover:bg-studio-control-hover"
                  : "border-slate-200 bg-white text-slate-800 shadow-2xs hover:bg-slate-50"
              )}
            >
              <activeLangConfig.Icon className="size-3.5 shrink-0" />
              <span className="text-xs">{activeLangConfig.label}</span>
              <CaretDownIcon
                className={cn(
                  "transition-transform",
                  isDark ? "text-slate-400" : "text-slate-500",
                  langDropdownOpen && "rotate-180"
                )}
              />
            </button>

            {langDropdownOpen && (
              <div
                className={cn(
                  "absolute left-0 top-full z-50 mt-1.5 w-44 rounded-xl border p-1.5 shadow-xl",
                  isDark
                    ? "border-studio-control-border bg-studio-control backdrop-blur-md"
                    : "border-slate-200 bg-white"
                )}
              >
                {COMPILER_LANGUAGES.map((lang) => {
                  const LangIcon = lang.Icon;
                  return (
                    <button
                      key={lang.id}
                      type="button"
                      onClick={() => handleLanguageChange(lang.id)}
                      className={cn(
                        "flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-left text-xs transition-colors cursor-pointer",
                        isDark
                          ? "text-slate-200 hover:bg-studio-control-hover"
                          : "text-slate-800 hover:bg-slate-100"
                      )}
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

          <span
            className={cn(
              "hidden md:inline-flex items-center gap-1.5 text-[11px] font-mono",
              isDark ? "text-slate-400" : "text-slate-500"
            )}
          >
            <span>{activeLangConfig.file}</span>
            {isDirty && (
              <span
                className="size-1.5 rounded-full bg-amber-400"
                title="Unsaved changes"
              />
            )}
          </span>

          {/* Save Draft */}
          <button
            type="button"
            onClick={handleSaveDraft}
            disabled={isSavingDraft}
            title="Save Draft (Ctrl+S)"
            className={cn(
              "hidden sm:inline-flex h-8 items-center justify-center gap-1.5 rounded-full border px-4 text-xs font-medium disabled:opacity-60 transition-colors cursor-pointer",
              isDark
                ? "border-studio-control-border bg-studio-control text-slate-200 hover:bg-studio-control-hover"
                : "border-slate-200 bg-white text-slate-700 shadow-2xs hover:bg-slate-50"
            )}
          >
            {isSavingDraft ? (
              <Loader2 className="size-3 animate-spin" />
            ) : savedDraft ? (
              <Check className="size-3 text-emerald-500" />
            ) : null}
            <span>{isSavingDraft ? "Saving..." : savedDraft ? "Saved!" : "Save Draft"}</span>
          </button>

          {/* Run Code */}
          <button
            type="button"
            onClick={() => onRunCode(code, selectedLang)}
            disabled={isRunning}
            title="Run Code (Ctrl+Enter)"
            className="inline-flex h-8 items-center gap-2 rounded-full bg-ai-accent px-4 text-xs font-semibold text-white shadow-[0px_1px_3px_rgba(107,66,246,0.35)] transition-all hover:bg-ai-accent-hover active:scale-95 disabled:opacity-60 cursor-pointer"
          >
            {isRunning ? (
              <Loader2 className="size-3 animate-spin" />
            ) : (
              <Play className="size-3 fill-white" />
            )}
            <span>{isRunning ? "Running..." : "Run Code"}</span>
          </button>
        </div>

        {/* Right: Console Expand (if collapsed), Copy, Download, Settings, Reset & Fullscreen */}
        <div className="flex items-center gap-1 sm:gap-1.5">
          {isConsoleCollapsed && onExpandConsole && (
            <button
              type="button"
              onClick={onExpandConsole}
              className={cn(
                "inline-flex h-8 items-center gap-1.5 rounded-full border px-3.5 text-xs font-medium transition-colors cursor-pointer",
                isDark
                  ? "border-studio-control-border bg-studio-control text-slate-200 hover:bg-studio-control-hover"
                  : "border-slate-200 bg-white text-slate-700 shadow-2xs hover:bg-slate-50"
              )}
              title="Open Terminal"
            >
              <Terminal className={cn("size-3.5", isDark ? "text-purple-300" : "text-ai-accent")} />
              <span className="hidden sm:inline">Terminal</span>
            </button>
          )}

          <button
            type="button"
            onClick={handleCopyCode}
            className={cn("hidden sm:flex", iconBtnCls)}
            title="Copy code"
            aria-label="Copy code"
          >
            {copiedCode ? (
              <Check className="size-3.5 text-emerald-500" />
            ) : (
              <Copy className="size-3.5" />
            )}
          </button>

          <button
            type="button"
            onClick={handleDownloadCode}
            className={cn("hidden sm:flex", iconBtnCls)}
            title={`Download ${activeLangConfig.file}`}
            aria-label={`Download ${activeLangConfig.file}`}
          >
            <Download className="size-3.5" />
          </button>

          {/* Editor Settings Popover */}
          <div ref={settingsRef} className="relative">
            <button
              type="button"
              onClick={() => setSettingsOpen((o) => !o)}
              className={cn(
                iconBtnCls,
                settingsOpen && (isDark ? "bg-studio-control-hover text-slate-200" : "bg-slate-200 text-slate-900")
              )}
              title="Editor settings"
              aria-label="Editor settings"
            >
              <Settings className="size-3.5" />
            </button>

            {settingsOpen && (
              <div
                className={cn(
                  "absolute right-0 top-full z-50 mt-1.5 w-76 rounded-xl border p-3.5 shadow-xl",
                  isDark
                    ? "border-studio-control-border bg-studio-card-header text-slate-200"
                    : "border-slate-200 bg-white text-slate-800"
                )}
              >
                <div className="mb-3 flex items-center justify-between">
                  <span
                    className={cn(
                      "text-[11px] font-semibold uppercase tracking-wide",
                      isDark ? "text-slate-400" : "text-slate-500"
                    )}
                  >
                    Editor Settings
                  </span>
                  <button
                    type="button"
                    onClick={resetSettings}
                    className={cn(
                      "text-[11px] font-medium cursor-pointer",
                      isDark ? "text-purple-300 hover:text-purple-200" : "text-ai-accent hover:underline"
                    )}
                  >
                    Reset
                  </button>
                </div>

                <div className="space-y-3 text-xs">
                  {/* Theme */}
                  <div className="flex items-center justify-between gap-2">
                    <span className="shrink-0">Theme</span>
                    <div className="flex items-center gap-1">
                      {(
                        [
                          { id: "light", label: "Light" },
                          { id: "dark", label: "Dark" },
                        ] as const
                      ).map((t) => (
                        <button
                          key={t.id}
                          type="button"
                          onClick={() => onThemeChange?.(t.id)}
                          className={cn(
                            "h-6 rounded-full px-3 text-[11px] font-medium transition-colors cursor-pointer",
                            theme === t.id ? "bg-ai-accent text-white" : inactiveOptionBtnCls
                          )}
                        >
                          {t.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Font Family */}
                  <div className="flex items-center justify-between gap-2">
                    <span className="shrink-0">Font</span>
                    <div className="flex items-center gap-1">
                      {FONT_FAMILIES.map((f) => (
                        <button
                          key={f.key}
                          type="button"
                          onClick={() => updateSettings({ fontFamily: f.key })}
                          className={cn(
                            "h-6 rounded-full px-2 text-[10px] font-medium transition-colors cursor-pointer",
                            settings.fontFamily === f.key ? "bg-ai-accent text-white" : inactiveOptionBtnCls
                          )}
                        >
                          {f.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Font Size */}
                  <div className="flex items-center justify-between gap-2">
                    <span className="shrink-0">Font Size</span>
                    <div className="flex items-center gap-1">
                      {FONT_SIZES.map((sz) => (
                        <button
                          key={sz}
                          type="button"
                          onClick={() => updateSettings({ fontSize: sz })}
                          className={cn(
                            "h-6 w-6 rounded-full text-[10px] font-medium transition-colors cursor-pointer",
                            settings.fontSize === sz ? "bg-ai-accent text-white" : inactiveOptionBtnCls
                          )}
                        >
                          {sz}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Line Spacing */}
                  <div className="flex items-center justify-between gap-2">
                    <span className="shrink-0">Line Spacing</span>
                    <div className="flex items-center gap-1">
                      {LINE_HEIGHTS.map((lh) => (
                        <button
                          key={lh}
                          type="button"
                          onClick={() => updateSettings({ lineHeight: lh })}
                          className={cn(
                            "h-6 rounded-full px-1.5 text-[10px] font-medium transition-colors cursor-pointer",
                            settings.lineHeight === lh ? "bg-ai-accent text-white" : inactiveOptionBtnCls
                          )}
                        >
                          {lh}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Tab Size */}
                  <div className="flex items-center justify-between">
                    <span>Tab Size</span>
                    <div className="flex items-center gap-1">
                      {([2, 4] as const).map((tab) => (
                        <button
                          key={tab}
                          type="button"
                          onClick={() => updateSettings({ tabSize: tab })}
                          className={cn(
                            "h-6 rounded-full px-3 text-[11px] font-medium transition-colors cursor-pointer",
                            settings.tabSize === tab ? "bg-ai-accent text-white" : inactiveOptionBtnCls
                          )}
                        >
                          {tab}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Word Wrap */}
                  <label className="flex cursor-pointer items-center justify-between">
                    <span>Word Wrap</span>
                    <input
                      type="checkbox"
                      checked={settings.wordWrap}
                      onChange={(e) => updateSettings({ wordWrap: e.target.checked })}
                      className="size-3.5 accent-[#6B42F6] cursor-pointer"
                    />
                  </label>

                  {/* Line Numbers */}
                  <label className="flex cursor-pointer items-center justify-between">
                    <span>Line Numbers</span>
                    <input
                      type="checkbox"
                      checked={settings.lineNumbers}
                      onChange={(e) => updateSettings({ lineNumbers: e.target.checked })}
                      className="size-3.5 accent-[#6B42F6] cursor-pointer"
                    />
                  </label>

                  {/* Minimap */}
                  <label className="flex cursor-pointer items-center justify-between">
                    <span>Minimap</span>
                    <input
                      type="checkbox"
                      checked={settings.minimap}
                      onChange={(e) => updateSettings({ minimap: e.target.checked })}
                      className="size-3.5 accent-[#6B42F6] cursor-pointer"
                    />
                  </label>
                </div>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={handleResetCode}
            className={iconBtnCls}
            title="Reset to default template"
            aria-label="Reset code"
          >
            <RotateCcw className="size-3.5" />
          </button>

          <button
            type="button"
            onClick={() => setIsFullscreen(!isFullscreen)}
            className={iconBtnCls}
            title={isFullscreen ? "Exit Fullscreen (Esc)" : "Fullscreen"}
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
      <div
        className={cn(
          "relative flex-1 min-h-0 w-full h-full overflow-hidden",
          isDark ? "bg-studio-card" : "bg-white"
        )}
      >
        <CodeEditor
          language={activeLangConfig.monacoLanguage}
          theme={isDark ? "techlearns-dark" : "vs"}
          value={code}
          onChange={(value) => setCode(value || "")}
          onMount={handleEditorMount}
          options={{
            fontFamily: activeFont.css,
            fontSize: settings.fontSize,
            lineHeight: Math.round(settings.fontSize * settings.lineHeight),
            tabSize: settings.tabSize,
            wordWrap: settings.wordWrap ? "on" : "off",
            lineNumbers: settings.lineNumbers ? "on" : "off",
            minimap: { enabled: settings.minimap },
          }}
        />
      </div>

      {/* Compact Editor Status Bar */}
      <div
        className={cn(
          "flex h-6 shrink-0 items-center justify-between border-t px-3 font-mono text-[10px] select-none",
          isDark
            ? "border-studio-panel-border bg-studio-card-header text-slate-400"
            : "border-slate-200 bg-[#F8FAFC] text-slate-500"
        )}
      >
        <div className="flex items-center gap-3">
          <span>
            Ln {cursorPos.line}, Col {cursorPos.col}
          </span>
          {cursorPos.selected > 0 && (
            <span className={isDark ? "text-purple-300" : "text-ai-accent"}>
              ({cursorPos.selected} selected)
            </span>
          )}
          <span className={cn("hidden sm:inline", isDark ? "text-slate-500" : "text-slate-400")}>
            Ctrl+Enter Run · Ctrl+S Save
          </span>
        </div>

        <div className="flex items-center gap-3">
          <span>Spaces: {settings.tabSize}</span>
          <span>UTF-8</span>
          <span className="hidden sm:inline">{activeLangConfig.label}</span>
        </div>
      </div>
    </div>
  );
}
