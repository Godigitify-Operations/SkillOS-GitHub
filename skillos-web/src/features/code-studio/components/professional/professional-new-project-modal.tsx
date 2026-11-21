"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { X, Code2, Sparkles, FolderPlus, Globe, Lock } from "lucide-react";
import { toast } from "sonner";
import {
  PythonIcon,
  JavaScriptIcon,
  TypeScriptIcon,
  CppIcon,
  JavaIcon,
} from "@/features/code-studio/components/problem-solving/language-icons";

interface ProfessionalNewProjectModalProps {
  isOpen: boolean;
  onClose: () => void;
  onProjectCreated?: (project: {
    id: string;
    name: string;
    language: string;
    primaryLang: "python" | "javascript" | "cpp" | "general";
  }) => void;
}

const LANGUAGES = [
  { id: "python", name: "Python", icon: PythonIcon, ext: ".py", defaultName: "my-python-app" },
  { id: "javascript", name: "JavaScript", icon: JavaScriptIcon, ext: ".js", defaultName: "node-service" },
  { id: "typescript", name: "TypeScript", icon: TypeScriptIcon, ext: ".ts", defaultName: "ts-fullstack" },
  { id: "cpp", name: "C++", icon: CppIcon, ext: ".cpp", defaultName: "cpp-algorithms" },
  { id: "java", name: "Java", icon: JavaIcon, ext: ".java", defaultName: "spring-starter" },
] as const;

const TEMPLATES = [
  { id: "blank", name: "Blank Project", desc: "Clean slate with entrypoint script." },
  { id: "api", name: "REST API Starter", desc: "FastAPI / Express setup with endpoints & swagger." },
  { id: "cli", name: "CLI Tool", desc: "Argument parser, formatting & logging ready." },
  { id: "dsa", name: "DSA Playground", desc: "Data structures, test runner & benchmarks." },
];

export function ProfessionalNewProjectModal({
  isOpen,
  onClose,
  onProjectCreated,
}: ProfessionalNewProjectModalProps) {
  const router = useRouter();
  const [name, setName] = useState("AI-Agent-V2");
  const [selectedLang, setSelectedLang] = useState<string>("python");
  const [selectedTemplate, setSelectedTemplate] = useState<string>("blank");
  const [isPrivate, setIsPrivate] = useState<boolean>(true);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      toast.error("Project name cannot be empty");
      return;
    }

    setIsSubmitting(true);
    const newProjectId = `proj-${Date.now().toString().slice(-4)}`;

    const primaryLangMap: Record<string, "python" | "javascript" | "cpp" | "general"> = {
      python: "python",
      javascript: "javascript",
      typescript: "javascript",
      cpp: "cpp",
      java: "general",
    };

    onProjectCreated?.({
      id: newProjectId,
      name: name.trim(),
      language: selectedLang.toUpperCase(),
      primaryLang: primaryLangMap[selectedLang] || "general",
    });

    toast.success(`Project "${name}" created!`, {
      description: "Redirecting to Code Studio workspace...",
    });

    setTimeout(() => {
      setIsSubmitting(false);
      onClose();
      router.push(
        `/students/code-studio/problem-solving?project=${newProjectId}&lang=${selectedLang}&template=${selectedTemplate}`
      );
    }, 400);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs animate-in fade-in duration-200">
      <div className="relative w-full max-w-lg rounded-2xl bg-white shadow-2xl border border-slate-200/80 p-6 sm:p-7">
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-slate-100">
          <div className="flex items-center gap-2.5">
            <div className="flex size-9 items-center justify-center rounded-xl bg-[#EEF2FF] text-[#4F46E5]">
              <FolderPlus className="size-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-slate-900">New Project</h2>
              <p className="text-xs text-slate-500">Create a new development sandbox in Techlearns Studio</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition-colors"
          >
            <X className="size-5" />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="mt-5 space-y-4.5">
          {/* Project Name */}
          <div>
            <label htmlFor="proj-name" className="block text-xs font-semibold text-slate-700 mb-1.5">
              Project Name
            </label>
            <input
              id="proj-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. taskflow-backend"
              className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#4F46E5] focus:outline-hidden focus:ring-2 focus:ring-[#4F46E5]/20"
              autoFocus
            />
          </div>

          {/* Language Selection */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Programming Language
            </label>
            <div className="grid grid-cols-5 gap-2">
              {LANGUAGES.map((lang) => {
                const Icon = lang.icon;
                const isSelected = selectedLang === lang.id;
                return (
                  <button
                    key={lang.id}
                    type="button"
                    onClick={() => {
                      setSelectedLang(lang.id);
                      if (name === "AI-Agent-V2") setName(lang.defaultName);
                    }}
                    className={`flex flex-col items-center justify-center gap-1 rounded-xl p-2.5 border transition-all cursor-pointer ${
                      isSelected
                        ? "border-[#4F46E5] bg-[#EEF2FF] text-[#4F46E5] shadow-xs"
                        : "border-slate-200 bg-white hover:bg-slate-50 text-slate-700"
                    }`}
                  >
                    <Icon className="size-5" />
                    <span className="text-[11px] font-semibold">{lang.name}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Template Selection */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Starter Template
            </label>
            <div className="grid grid-cols-2 gap-2">
              {TEMPLATES.map((tmpl) => {
                const isSelected = selectedTemplate === tmpl.id;
                return (
                  <button
                    key={tmpl.id}
                    type="button"
                    onClick={() => setSelectedTemplate(tmpl.id)}
                    className={`text-left p-3 rounded-xl border transition-all cursor-pointer ${
                      isSelected
                        ? "border-[#4F46E5] bg-[#EEF2FF]/60 text-slate-900 shadow-2xs"
                        : "border-slate-200 bg-white hover:bg-slate-50 text-slate-700"
                    }`}
                  >
                    <div className="flex items-center gap-1.5">
                      <Sparkles className={`size-3.5 ${isSelected ? "text-[#4F46E5]" : "text-slate-400"}`} />
                      <span className="text-xs font-bold">{tmpl.name}</span>
                    </div>
                    <p className="mt-1 text-[11px] text-slate-500 line-clamp-1">{tmpl.desc}</p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Visibility Toggle */}
          <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50/70 p-3">
            <div className="flex items-center gap-2.5">
              {isPrivate ? (
                <Lock className="size-4 text-amber-600" />
              ) : (
                <Globe className="size-4 text-emerald-600" />
              )}
              <div>
                <p className="text-xs font-semibold text-slate-800">
                  {isPrivate ? "Private Project" : "Public Project"}
                </p>
                <p className="text-[11px] text-slate-500">
                  {isPrivate ? "Only you and invited collaborators can view" : "Visible to all Techlearns members"}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setIsPrivate((prev) => !prev)}
              className="text-xs font-semibold text-[#4F46E5] hover:underline"
            >
              Change
            </button>
          </div>

          {/* Action Buttons */}
          <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="inline-flex items-center gap-2 rounded-xl bg-[#4F46E5] px-5 py-2.5 text-xs font-bold text-white shadow-sm transition-all hover:bg-[#4338CA] active:scale-95 disabled:opacity-50"
            >
              {isSubmitting ? (
                <span>Creating...</span>
              ) : (
                <>
                  <Code2 className="size-4" />
                  <span>Create Project</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

