"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Lock,
  Plus,
  Folder,
  FolderOpen,
  ChevronDown,
  FileText,
  Play,
  Share2,
  Trash2,
  Copy,
  Check,
  PanelLeft,
  Sparkles,
} from "lucide-react";
import Editor, { type Monaco } from "@monaco-editor/react";
import { toast } from "sonner";
import { InviteCollaboratorsDialog } from "@/features/code-studio/components/problem-solving/invite-collaborators-dialog";
import { PythonIcon } from "@/features/code-studio/components/problem-solving/language-icons";
import { STUDENT_DASHBOARD_PATH } from "@/lib/routes";
import { cn } from "@/lib/utils";
import { THEME_COLORS } from "@/lib/theme-colors";

const SAMPLE_CODE = `# AI Agent: A simple conversational agent using OpenAI
import os
from openai import OpenAI

# Initialize the OpenAI client
client = OpenAI(api_key=os.getenv("OPENAI_API_KEY"))

def chat_with_agent(user_input: str) -> str:
    """
    Returns a response from the AI agent for the given input.
    """
    response = client.chat.completions.create(
        model="gpt-4o-mini",
        messages=[
            {"role": "system", "content": "You are a helpful learning assistant."},
            {"role": "user", "content": user_input}
        ],
        temperature=0.7,
    )
    return response.choices[0].message.content

if __name__ == "__main__":
    question = input("Ask something: ")
    print(chat_with_agent(question))
`;

/**
 * Project Workspace Screen matching Figma Frame #452:2657 ("project workspace"):
 * - LeftSidebar (249px):
 *     - "My Workspace" header with lock icon & "+" create button
 *     - Tree Explorer: All Files, Projects (AI-Agent > src > main.py, utils.py, requirements.txt, DataViz, WebApp, DSA-Practice)
 *     - COLLABORATORS Section: Active members (You, Riya Sharma with green active dot, Karan Mehta) & "+ Invite people" button
 *     - Workspace Storage indicator: "2.4 GB of 10 GB used"
 * - Main CenterEditorArea:
 *     - Tabs Bar: main.py, Add Tab, Python selector, "▶ Run" CTA, Users in file avatar stack, Share icon
 *     - Monaco Editor with live collaborative cursor tags (Riya in purple, Karan in green)
 *     - Output / Terminal Bottom Panel: Execution Successful pill, run duration, and agent dialogue output
 */
export function ProjectWorkspaceScreen() {
  const [code, setCode] = useState(SAMPLE_CODE);
  const [activeTab, setActiveTab] = useState("main.py");
  const [consoleTab, setConsoleTab] = useState<"output" | "terminal" | "problems" | "console">("output");
  const [isInviteDialogOpen, setIsInviteDialogOpen] = useState(false);
  const [isRunning, setIsRunning] = useState(false);
  const [outputLogs, setOutputLogs] = useState<string[]>([
    "Ask something: How can I build an AI agent?",
    "You can build an AI agent using a language model (like OpenAI's GPT), a framework (such as LangChain or LlamaIndex), and tools for memory, actions and data access.",
  ]);
  const [runDuration, setRunDuration] = useState("425 ms");
  const [executionSuccess, setExecutionSuccess] = useState(true);

  // Tree toggle states
  const [isProjectsOpen, setIsProjectsOpen] = useState(true);
  const [isAiAgentOpen, setIsAiAgentOpen] = useState(true);
  const [isSrcOpen, setIsSrcOpen] = useState(true);
  const [isCollaboratorsListOpen, setIsCollaboratorsListOpen] = useState(true);
  const [isTerminalCollapsed, setIsTerminalCollapsed] = useState(false);
  const [isMobileFilesOpen, setIsMobileFilesOpen] = useState(false);

  // Pinned full-viewport workspace: ensure no scrollbar gutter leaks
  useEffect(() => {
    const originalGutter = document.documentElement.style.scrollbarGutter;
    const originalOverflow = document.documentElement.style.overflow;
    document.documentElement.style.scrollbarGutter = "auto";
    document.documentElement.style.overflow = "hidden";

    return () => {
      document.documentElement.style.scrollbarGutter = originalGutter;
      document.documentElement.style.overflow = originalOverflow;
    };
  }, []);

  // Keyboard shortcut: Escape closes mobile drawer if open
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && isMobileFilesOpen) {
        setIsMobileFilesOpen(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isMobileFilesOpen]);

  const handleRunCode = () => {
    setIsRunning(true);
    setIsTerminalCollapsed(false);
    setTimeout(() => {
      setIsRunning(false);
      setExecutionSuccess(true);
      setRunDuration(`${Math.floor(Math.random() * 80) + 380} ms`);
      setOutputLogs([
        "Ask something: How can I build an AI agent?",
        "You can build an AI agent using a language model (like OpenAI's GPT), a framework (such as LangChain or LlamaIndex), and tools for memory, actions and data access.",
      ]);
      toast.success("Execution completed successfully! (Simulated Demo Run)");
    }, 500);
  };

  const handleClearOutput = () => {
    setOutputLogs([]);
    toast.info("Output cleared.");
  };

  const handleBeforeMount = (monaco: Monaco) => {
    monaco.editor.defineTheme("workspace-dark", {
      base: "vs-dark",
      inherit: true,
      rules: [
        { token: "comment", foreground: "4ADE80", fontStyle: "italic" },
        { token: "keyword", foreground: "F43F5E", fontStyle: "bold" },
        { token: "identifier", foreground: THEME_COLORS.studio.subtle.replace("#", "") },
        { token: "string", foreground: "FBBF24" },
        { token: "number", foreground: "C084FC" },
      ],
      colors: {
        "editor.background": THEME_COLORS.studio.editorBg,
        "editor.foreground": THEME_COLORS.studio.subtle,
        "editorLineNumber.foreground": THEME_COLORS.studio.editorLineNumber,
        "editorLineNumber.activeForeground": THEME_COLORS.studio.editorActiveLine,
        "editor.lineHighlightBackground": THEME_COLORS.studio.editorLine,
        "editorCursor.foreground": THEME_COLORS.studio.editorCursor,
        "editor.selectionBackground": THEME_COLORS.studio.editorSelection,
        "editorGutter.background": THEME_COLORS.studio.editorGutter,
      },
    });
  };

  return (
    <div className="flex h-screen max-h-screen w-full overflow-hidden bg-portal-bg p-2 sm:p-2.5 md:p-3 gap-2.5 sm:gap-3.5 font-sans text-slate-800 antialiased">
      {/* ============================================================ */}
      {/* Left Column: Aside - LeftSidebar (#452:2658) */}
      {/* ============================================================ */}
      <aside
        className={cn(
          "shrink-0 flex-col justify-between rounded-xl sm:rounded-2xl border border-studio-panel-border bg-studio-panel text-studio-muted shadow-2xl overflow-hidden transition-all",
          isMobileFilesOpen
            ? "fixed inset-y-2 left-2 z-40 w-[280px] sm:w-[320px] flex shadow-2xl"
            : "hidden md:flex md:w-[260px] lg:w-[280px] xl:w-[320px]"
        )}
      >
        {/* Top Section: Workspace & Files Explorer (#452:2659) */}
        <div className="flex-1 min-h-0 overflow-y-auto px-4 sm:px-5 py-3.5 space-y-4 text-xs">
          {/* Workspace Header (#452:2660) */}
          <div className="flex items-center justify-between pb-1">
            <div className="flex items-center gap-2 text-studio-subtle">
              <Link
                href={STUDENT_DASHBOARD_PATH}
                className="flex size-6 items-center justify-center rounded-md border border-studio-control-border bg-studio-control text-slate-400 hover:bg-studio-control-hover hover:text-white transition-colors cursor-pointer"
                title="Back to Dashboard"
                aria-label="Back to Dashboard"
              >
                <ArrowLeft className="size-3 text-slate-300" />
              </Link>
              <Lock className="size-3.5 text-studio-muted" />
              <span className="font-bold tracking-wide">My Workspace</span>
              <span className="inline-flex items-center gap-1 rounded bg-amber-500/20 px-1.5 py-0.5 text-[10px] font-semibold text-amber-300 border border-amber-500/30">
                <Sparkles className="size-2.5" />
                <span>Demo</span>
              </span>
            </div>
            <button
              type="button"
              onClick={() => toast.info("New Project dialog coming soon.")}
              className="flex size-5 items-center justify-center rounded bg-studio-accent text-white hover:bg-studio-accent-hover transition-colors cursor-pointer"
              title="Create file or project"
            >
              <Plus className="size-3.5" />
            </button>
          </div>

                {/* All Files Link (#452:2669) */}
                <button
                  type="button"
                  className="flex w-full items-center gap-2 rounded px-1.5 py-1 text-left text-studio-muted hover:bg-studio-control hover:text-studio-subtle transition-colors cursor-pointer"
                >
                  <Folder className="size-3.5 text-indigo-400" />
                  <span>All Files</span>
                </button>

                {/* File Tree (#452:2674) */}
                <div className="space-y-1">
                  {/* Projects header */}
                  <button
                    type="button"
                    onClick={() => setIsProjectsOpen(!isProjectsOpen)}
                    className="flex w-full items-center justify-between rounded px-1.5 py-1 text-left text-studio-muted hover:bg-studio-control hover:text-studio-subtle transition-colors cursor-pointer"
                  >
                    <div className="flex items-center gap-2">
                      <Folder className="size-3.5 text-indigo-400" />
                      <span>Projects</span>
                    </div>
                    <ChevronDown className={cn("size-3 text-slate-500 transition-transform", !isProjectsOpen && "-rotate-90")} />
                  </button>

                  {/* AI-Agent Tree (#452:2683) */}
                  {isProjectsOpen && (
                    <div className="ml-2.5 border-l border-slate-700/60 pl-2 space-y-1">
                      <button
                        type="button"
                        onClick={() => setIsAiAgentOpen(!isAiAgentOpen)}
                        className="flex w-full items-center justify-between rounded px-1 py-1 text-left font-bold text-studio-subtle hover:bg-studio-control transition-colors cursor-pointer"
                      >
                        <div className="flex items-center gap-2">
                          <FolderOpen className="size-3.5 text-indigo-400" />
                          <span>AI-Agent</span>
                        </div>
                        <ChevronDown className={cn("size-3 text-slate-500 transition-transform", !isAiAgentOpen && "-rotate-90")} />
                      </button>

                      {/* Inside AI-Agent (#452:2692) */}
                      {isAiAgentOpen && (
                        <div className="ml-2.5 border-l border-slate-700/50 pl-2 space-y-1">
                          {/* src folder */}
                          <button
                            type="button"
                            onClick={() => setIsSrcOpen(!isSrcOpen)}
                            className="flex w-full items-center gap-2 rounded px-1 py-0.5 text-studio-muted hover:text-studio-subtle transition-colors cursor-pointer"
                          >
                            <Folder className="size-3 text-slate-500" />
                            <span>src</span>
                          </button>

                          {/* Files inside src */}
                          {isSrcOpen && (
                            <div className="ml-2.5 space-y-0.5">
                              {/* main.py (Active) */}
                              <div
                                onClick={() => setActiveTab("main.py")}
                                className={cn(
                                  "flex items-center gap-2 rounded-md px-2 py-1 cursor-pointer transition-colors",
                                  activeTab === "main.py"
                                    ? "border border-indigo-500/40 bg-indigo-950/70 text-white font-semibold"
                                    : "text-studio-muted hover:bg-studio-control hover:text-studio-subtle"
                                )}
                              >
                                <PythonIcon className="size-3.5 shrink-0" />
                                <span className="font-mono text-xs">main.py</span>
                              </div>

                              {/* utils.py */}
                              <div
                                onClick={() => setActiveTab("utils.py")}
                                className={cn(
                                  "flex items-center gap-2 rounded-md px-2 py-1 cursor-pointer transition-colors",
                                  activeTab === "utils.py"
                                    ? "border border-indigo-500/40 bg-indigo-950/70 text-white font-semibold"
                                    : "text-studio-muted hover:bg-studio-control hover:text-studio-subtle"
                                )}
                              >
                                <PythonIcon className="size-3.5 shrink-0" />
                                <span className="font-mono text-xs">utils.py</span>
                              </div>
                            </div>
                          )}

                          {/* data folder */}
                          <div className="flex items-center gap-2 px-1 py-0.5 text-studio-muted">
                            <Folder className="size-3 text-slate-500" />
                            <span>data</span>
                          </div>

                          {/* requirements.txt */}
                          <div className="flex items-center gap-2 px-1 py-0.5 text-studio-muted">
                            <FileText className="size-3 text-slate-500" />
                            <span>requirements.txt</span>
                          </div>
                        </div>
                      )}

                      {/* Other Projects (#452:2720) */}
                      <div className="flex items-center gap-2 px-1 py-0.5 text-studio-muted hover:text-studio-subtle cursor-pointer">
                        <Folder className="size-3 text-slate-500" />
                        <span>DataViz</span>
                      </div>
                      <div className="flex items-center gap-2 px-1 py-0.5 text-studio-muted hover:text-studio-subtle cursor-pointer">
                        <Folder className="size-3 text-slate-500" />
                        <span>WebApp</span>
                      </div>
                      <div className="flex items-center gap-2 px-1 py-0.5 text-studio-muted hover:text-studio-subtle cursor-pointer">
                        <Folder className="size-3 text-slate-500" />
                        <span>DSA-Practice</span>
                      </div>
                    </div>
                  )}
                </div>

                {/* Collaborators Section (#452:2735) */}
                <div className="border-t border-slate-800/80 pt-3 space-y-2">
                  <div
                    onClick={() => setIsCollaboratorsListOpen(!isCollaboratorsListOpen)}
                    className="flex items-center justify-between text-left font-bold tracking-wider uppercase text-studio-muted cursor-pointer"
                  >
                    <span>COLLABORATORS</span>
                    <ChevronDown className={cn("size-3 transition-transform", !isCollaboratorsListOpen && "-rotate-90")} />
                  </div>

                  {isCollaboratorsListOpen && (
                    <div className="space-y-2">
                      {/* You (Owner) */}
                      <div className="flex items-center gap-2 py-0.5">
                        <div className="flex size-5 items-center justify-center rounded-full bg-slate-200 text-[9px] font-bold text-slate-600">
                          AD
                        </div>
                        <span className="text-xs text-studio-subtle">
                          You <span className="text-[10px] text-slate-500">(Owner)</span>
                        </span>
                      </div>

                      {/* Riya Sharma (Active online with green dot) */}
                      <div className="flex items-center justify-between py-0.5">
                        <div className="flex items-center gap-2">
                          <div className="relative">
                            <div className="flex size-5 items-center justify-center rounded-full bg-purple-100 text-[9px] font-bold text-indigo-700">
                              RS
                            </div>
                            <span className="absolute -top-0.5 -right-0.5 size-2 rounded-full bg-emerald-400 ring-1 ring-studio-panel" />
                          </div>
                          <span className="text-xs text-studio-subtle">Riya Sharma</span>
                        </div>
                        <span className="size-2 rounded-full bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.8)]" />
                      </div>

                      {/* Karan Mehta */}
                      <div className="flex items-center gap-2 py-0.5">
                        <div className="flex size-5 items-center justify-center rounded-full bg-blue-100 text-[9px] font-bold text-blue-700">
                          KM
                        </div>
                        <span className="text-xs text-studio-subtle">Karan Mehta</span>
                      </div>

                      {/* "+ Invite people" button (#452:2761) */}
                      <button
                        type="button"
                        onClick={() => setIsInviteDialogOpen(true)}
                        className="flex items-center gap-1.5 pt-1 text-xs font-semibold text-indigo-400 hover:text-white transition-colors cursor-pointer"
                      >
                        <span className="text-sm leading-none">+</span>
                        <span>Invite people</span>
                      </button>
                    </div>
                  )}
                </div>
              </div>

              {/* Bottom Storage Section with Circular Graph */}
              <div className="border-t border-slate-800/80 bg-[rgba(19,18,34,0.8)] px-4 sm:px-5 py-3.5">
                <div className="flex items-center gap-3.5">
                  {/* Circular Progress Gauge */}
                  <div className="relative size-11 sm:size-12 shrink-0">
                    <svg className="size-full -rotate-90" viewBox="0 0 44 44" aria-hidden="true">
                      <defs>
                        <linearGradient id="storageProgressGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                          <stop offset="0%" stopColor="#67E8F9" />
                          <stop offset="100%" stopColor="#38BDF8" />
                        </linearGradient>
                      </defs>
                      {/* Background Track */}
                      <circle
                        cx="22"
                        cy="22"
                        r="17"
                        fill="none"
                        stroke="rgba(255, 255, 255, 0.08)"
                        strokeWidth="3.5"
                      />
                      {/* Light Progress Ring (24%) */}
                      <circle
                        cx="22"
                        cy="22"
                        r="17"
                        fill="none"
                        stroke="url(#storageProgressGrad)"
                        strokeWidth="3.5"
                        strokeLinecap="round"
                        strokeDasharray="106.81"
                        strokeDashoffset="81.18"
                        className="transition-all duration-500 ease-out"
                      />
                    </svg>
                    {/* Center Percentage */}
                    <div className="absolute inset-0 flex items-center justify-center">
                      <span className="text-[10px] sm:text-[11px] font-bold text-white tracking-tight">24%</span>
                    </div>
                  </div>

                  {/* Storage Details */}
                  <div className="flex flex-col min-w-0">
                    <span className="text-xs font-semibold text-slate-200 truncate">Workspace Storage</span>
                    <span className="text-[11px] text-studio-muted mt-0.5">
                      <span className="font-medium text-slate-300">2.4 GB</span> of 10 GB used
                    </span>
                  </div>
                </div>
              </div>
          </aside>

        {/* ============================================================ */}
        {/* Right Area: Editor Card + Separate Terminal Card */}
        {/* ============================================================ */}
        <div className="flex flex-1 min-w-0 flex-col gap-2.5 sm:gap-3.5 h-full min-h-0 overflow-hidden">
          {/* 1. Main Editor Card */}
          <section className="flex flex-1 min-w-0 min-h-0 flex-col rounded-xl sm:rounded-2xl border border-studio-panel-border bg-studio-editor-bg shadow-xl overflow-hidden">
              {/* Editor Tabs Bar & Control Header (#452:2776) */}
              <div className="flex h-10 shrink-0 items-center justify-between border-b border-studio-panel-border bg-studio-card-header px-3">
                {/* Left: Active File Tabs (#452:2777) & Back link */}
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setIsMobileFilesOpen(!isMobileFilesOpen)}
                    className="flex md:hidden size-7 items-center justify-center rounded text-slate-400 hover:bg-studio-control-hover hover:text-white transition-colors cursor-pointer"
                    title="Toggle Workspace Files"
                    aria-label="Toggle Workspace Files"
                  >
                    <PanelLeft className="size-3.5" />
                  </button>
                  <Link
                    href={STUDENT_DASHBOARD_PATH}
                    className="flex size-7 items-center justify-center rounded text-slate-400 hover:bg-studio-control-hover hover:text-white transition-colors cursor-pointer"
                    title="Back to Dashboard"
                    aria-label="Back to Dashboard"
                  >
                    <ArrowLeft className="size-3.5" />
                  </Link>
                  <div className="h-4 w-px bg-slate-800" />
                  <div className="flex h-8 items-center gap-2 rounded-t-md border-t border-x border-studio-control-border bg-studio-control px-3 text-xs text-white">
                    <PythonIcon className="size-3.5 shrink-0" />
                    <span className="font-mono text-xs">{activeTab}</span>
                    <button
                      type="button"
                      className="text-slate-400 hover:text-white transition-colors"
                      aria-label="Close tab"
                    >
                      ✕
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={() => toast.info("New tab created.")}
                    className="flex size-7 items-center justify-center text-slate-400 hover:text-white transition-colors cursor-pointer"
                    aria-label="New tab"
                  >
                    +
                  </button>
                </div>

                {/* Right: Controls (#452:2789) */}
                <div className="flex items-center gap-3">
                  {/* Language Indicator */}
                  <div className="flex h-7 items-center gap-1.5 rounded-md border border-studio-control-border bg-studio-control px-2.5 text-xs text-slate-200">
                    <PythonIcon className="size-3.5" />
                    <span className="text-[11px] font-semibold">Python</span>
                    <ChevronDown className="size-3 text-slate-400" />
                  </div>

                  {/* Run Button (#452:2799) */}
                  <button
                    type="button"
                    onClick={handleRunCode}
                    disabled={isRunning}
                    className="flex h-7 items-center gap-1.5 rounded bg-studio-accent px-3 text-xs font-bold text-white shadow-sm hover:bg-studio-accent-hover active:scale-95 transition-all cursor-pointer disabled:opacity-50"
                  >
                    <Play className="size-3 fill-white" />
                    <span>{isRunning ? "Running..." : "Run"}</span>
                  </button>

                  {/* Overlapping Collaborators Avatar Stack (#452:2809) */}
                  <div
                    onClick={() => setIsInviteDialogOpen(true)}
                    className="flex items-center -space-x-1.5 cursor-pointer hover:opacity-90 transition-opacity"
                    title="Active collaborators in this session"
                  >
                    <div className="flex size-5 items-center justify-center rounded-full bg-slate-200 text-[9px] font-bold text-slate-600 ring-1 ring-studio-card-header">
                      AD
                    </div>
                    <div className="flex size-5 items-center justify-center rounded-full bg-purple-100 text-[9px] font-bold text-indigo-700 ring-1 ring-studio-card-header">
                      RS
                    </div>
                    <div className="flex size-5 items-center justify-center rounded-full bg-blue-100 text-[9px] font-bold text-blue-700 ring-1 ring-studio-card-header">
                      KM
                    </div>
                  </div>

                  {/* Share Action Icon (#452:2815) */}
                  <button
                    type="button"
                    onClick={() => setIsInviteDialogOpen(true)}
                    className="flex size-7 items-center justify-center rounded text-slate-300 hover:bg-studio-control-hover hover:text-white transition-colors cursor-pointer"
                    title="Share and invite collaborators"
                    aria-label="Share workspace"
                  >
                    <Share2 className="size-4" />
                  </button>
                </div>
              </div>

              {/* Monaco Editor Area with Real-Time Collaborative Cursors (#452:2860) */}
              <div className="relative flex-1 min-h-0 w-full overflow-hidden bg-studio-editor-bg pl-3.5 sm:pl-4.5">
                <Editor
                  height="100%"
                  width="100%"
                  language="python"
                  theme="workspace-dark"
                  value={code}
                  onChange={(val) => setCode(val || "")}
                  beforeMount={handleBeforeMount}
                  options={{
                    fontSize: 13,
                    fontFamily: "var(--font-mono), 'Fira Code', 'Cascadia Code', Consolas, monospace",
                    lineNumbers: "on",
                    glyphMargin: false,
                    folding: true,
                    lineDecorationsWidth: 14,
                    lineNumbersMinChars: 3,
                    minimap: { enabled: false },
                    scrollBeyondLastLine: false,
                    automaticLayout: true,
                    tabSize: 4,
                    renderLineHighlight: "all",
                    overviewRulerBorder: false,
                    overviewRulerLanes: 0,
                    hideCursorInOverviewRuler: true,
                    scrollbar: {
                      vertical: "auto",
                      horizontal: "auto",
                      verticalScrollbarSize: 8,
                      horizontalScrollbarSize: 8,
                    },
                    cursorBlinking: "smooth",
                    smoothScrolling: true,
                    padding: { top: 12, bottom: 12 },
                  }}
                />

                {/* Simulated Real-Time Collaborative Cursors Overlay (#452:2951, #452:2958) */}
                {/* Riya's Cursor (Line 16, Purple Tag) */}
                <div
                  className="pointer-events-none absolute left-[440px] top-[280px] z-20 flex flex-col items-start animate-pulse"
                  style={{ animationDuration: "3s" }}
                >
                  <div className="rounded bg-purple-600 px-1.5 py-0.5 text-[9px] font-bold text-white shadow-md">
                    Riya
                  </div>
                  <div className="h-4 w-0.5 bg-purple-600" />
                </div>

                {/* Karan's Cursor (Line 17, Green Tag) */}
                <div
                  className="pointer-events-none absolute left-[520px] top-[298px] z-20 flex flex-col items-start animate-pulse"
                  style={{ animationDuration: "2.5s" }}
                >
                  <div className="h-4 w-0.5 bg-emerald-600" />
                  <div className="rounded bg-emerald-600 px-1.5 py-0.5 text-[9px] font-bold text-white shadow-md">
                    Karan
                  </div>
                </div>
              </div>

          </section>

          {/* 2. Separate Terminal / Console Card */}
          <div
            className={cn(
              "shrink-0 flex flex-col rounded-xl sm:rounded-2xl border border-studio-panel-border bg-studio-panel shadow-xl overflow-hidden transition-all duration-200 ease-in-out",
              isTerminalCollapsed ? "h-9" : "h-48 sm:h-52"
            )}
          >
            {/* Tab Bar (#452:2818) */}
            <div className="flex h-9 shrink-0 items-center justify-between border-b border-studio-panel-border bg-studio-card-header/70 px-4 sm:px-5 md:px-6 text-xs">
              <div className="flex items-center gap-4">
                <button
                  type="button"
                  onClick={() => {
                    setConsoleTab("output");
                    if (isTerminalCollapsed) setIsTerminalCollapsed(false);
                  }}
                  className={cn(
                    "py-1.5 font-bold transition-colors cursor-pointer",
                    consoleTab === "output"
                      ? "border-b-2 border-indigo-500 text-white"
                      : "text-studio-muted hover:text-white"
                  )}
                >
                  Output
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setConsoleTab("terminal");
                    if (isTerminalCollapsed) setIsTerminalCollapsed(false);
                  }}
                  className={cn(
                    "py-1.5 font-medium transition-colors cursor-pointer",
                    consoleTab === "terminal"
                      ? "border-b-2 border-indigo-500 text-white"
                      : "text-studio-muted hover:text-white"
                  )}
                >
                  Terminal
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setConsoleTab("problems");
                    if (isTerminalCollapsed) setIsTerminalCollapsed(false);
                  }}
                  className={cn(
                    "flex items-center gap-1 py-1.5 font-medium transition-colors cursor-pointer",
                    consoleTab === "problems"
                      ? "border-b-2 border-indigo-500 text-white"
                      : "text-studio-muted hover:text-white"
                  )}
                >
                  <span>Problems</span>
                  <span className="rounded-full bg-slate-700/70 px-1.5 text-[10px] text-studio-subtle">0</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setConsoleTab("console");
                    if (isTerminalCollapsed) setIsTerminalCollapsed(false);
                  }}
                  className={cn(
                    "py-1.5 font-medium transition-colors cursor-pointer",
                    consoleTab === "console"
                      ? "border-b-2 border-indigo-500 text-white"
                      : "text-studio-muted hover:text-white"
                  )}
                >
                  Console
                </button>
              </div>

              {/* Console Controls (#452:2833) */}
              <div className="flex items-center gap-2 sm:gap-3 text-xs text-studio-muted">
                {!isTerminalCollapsed && (
                  <>
                    <button
                      type="button"
                      onClick={handleClearOutput}
                      className="flex items-center gap-1 hover:text-white transition-colors cursor-pointer"
                      title="Clear console output"
                    >
                      <Trash2 className="size-3" />
                      <span className="text-[11px]">Clear Output</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        if (typeof window !== "undefined") {
                          navigator.clipboard.writeText(outputLogs.join("\n"));
                          toast.success("Output copied to clipboard");
                        }
                      }}
                      className="hover:text-white transition-colors cursor-pointer"
                      title="Copy output"
                    >
                      <Copy className="size-3" />
                    </button>
                  </>
                )}

                {/* Collapse / Expand Toggle Button */}
                <button
                  type="button"
                  onClick={() => setIsTerminalCollapsed(!isTerminalCollapsed)}
                  className="flex items-center gap-1 rounded px-1.5 py-0.5 text-slate-400 hover:bg-studio-control-hover hover:text-white transition-colors cursor-pointer"
                  title={isTerminalCollapsed ? "Expand Terminal" : "Collapse Terminal"}
                  aria-label={isTerminalCollapsed ? "Expand Terminal" : "Collapse Terminal"}
                >
                  <ChevronDown
                    className={cn(
                      "size-3.5 transition-transform duration-200",
                      isTerminalCollapsed ? "rotate-180" : ""
                    )}
                  />
                  <span className="text-[11px] font-medium">{isTerminalCollapsed ? "Expand" : "Collapse"}</span>
                </button>
              </div>
            </div>

            {/* Console Output Body (#452:2846) */}
            {!isTerminalCollapsed && (
              <div className="flex-1 min-h-0 overflow-y-auto px-4 sm:px-5 md:px-6 py-3.5 space-y-2 text-xs font-mono">
                {executionSuccess && (
                  <div className="flex items-center gap-2">
                    <div className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-bold text-emerald-400">
                      <Check className="size-3" />
                      <span>Execution Successful</span>
                    </div>
                    <span className="text-[11px] text-slate-500">{runDuration}</span>
                  </div>
                )}

                <div className="space-y-1 text-slate-300">
                  {outputLogs.map((line, idx) => (
                    <p key={idx} className={idx === 0 ? "text-studio-muted" : "text-studio-subtle"}>
                      {line}
                    </p>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Backdrop for Mobile File Drawer */}
        {isMobileFilesOpen && (
          <div
            role="presentation"
            onClick={() => setIsMobileFilesOpen(false)}
            className="fixed inset-0 z-30 bg-black/50 backdrop-blur-xs md:hidden"
          />
        )}

        {/* Invite Collaborators Dialog Modal (#452:2393) */}
        <InviteCollaboratorsDialog
          isOpen={isInviteDialogOpen}
          onClose={() => setIsInviteDialogOpen(false)}
        />
      </div>
  );
}
