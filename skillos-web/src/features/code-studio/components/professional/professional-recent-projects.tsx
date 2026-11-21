"use client";

import { MoreVertical, Code, Link2 } from "lucide-react";
import Link from "next/link";
import { toast } from "sonner";
import {
  PythonIcon,
  JavaScriptIcon,
  CppIcon,
} from "@/features/code-studio/components/problem-solving/language-icons";

export interface ProfessionalProject {
  id: string;
  name: string;
  languages: string[];
  editedAt: string;
  primaryLang: "python" | "javascript" | "cpp" | "general";
  collaborators: {
    name: string;
    avatarUrl?: string;
    initials: string;
  }[];
  extraCollaboratorsCount?: number;
}

export const DEFAULT_PROJECTS: ProfessionalProject[] = [
  {
    id: "proj-1",
    name: "AI-Agent",
    languages: ["Python", "Javascript"],
    editedAt: "Edited 2h ago",
    primaryLang: "python",
    collaborators: [
      { name: "Rohit Verma", initials: "RV" },
      { name: "Aarav Sharma", initials: "AS" },
    ],
    extraCollaboratorsCount: 1,
  },
  {
    id: "proj-2",
    name: "Web Dashboard",
    languages: ["Python", "Javascript"],
    editedAt: "Edited 1d ago",
    primaryLang: "javascript",
    collaborators: [
      { name: "Rohit Verma", initials: "RV" },
      { name: "Ananya Patel", initials: "AP" },
    ],
  },
  {
    id: "proj-3",
    name: "DSA Practice",
    languages: ["C++"],
    editedAt: "Edited 2d ago",
    primaryLang: "cpp",
    collaborators: [
      { name: "Rohit Verma", initials: "RV" },
      { name: "Kunal Ghosh", initials: "KG" },
    ],
  },
];

interface ProfessionalRecentProjectsProps {
  projects?: ProfessionalProject[];
}

/**
 * Working Professional Recent Projects Section
 * Matches Figma Frame #452:1115
 */
export function ProfessionalRecentProjects({
  projects = DEFAULT_PROJECTS,
}: ProfessionalRecentProjectsProps) {
  const handleCopyProjectLink = (projName: string, projId: string) => {
    if (typeof window !== "undefined") {
      const url = `${window.location.origin}/students/code-studio/problem-solving?project=${projId}`;
      navigator.clipboard?.writeText(url);
    }
    toast.success(`Share link for "${projName}" copied to clipboard!`);
  };

  const getBadgeStyle = (lang: ProfessionalProject["primaryLang"]) => {
    switch (lang) {
      case "python":
        return {
          bg: "bg-[#FFFBEB]",
          border: "border-[#FEF3C7]",
          text: "text-amber-700",
          icon: PythonIcon,
        };
      case "javascript":
        return {
          bg: "bg-[#FEFCE8]",
          border: "border-[#FEF9C3]",
          text: "text-yellow-700",
          icon: JavaScriptIcon,
        };
      case "cpp":
        return {
          bg: "bg-[#EFF6FF]",
          border: "border-[#DBEAFE]",
          text: "text-blue-700",
          icon: CppIcon,
        };
      default:
        return {
          bg: "bg-slate-50",
          border: "border-slate-200",
          text: "text-slate-700",
          icon: Code,
        };
    }
  };

  return (
    <div className="space-y-3.5">
      <div className="flex items-center justify-between">
        <h2 className="text-base font-bold text-[#0F172A]">
          Recent Projects
        </h2>
      </div>

      <div className="space-y-3">
        {projects.map((proj) => {
          const badge = getBadgeStyle(proj.primaryLang);
          const Icon = badge.icon;

          return (
            <div
              key={proj.id}
              className="flex items-center justify-between gap-4 rounded-2xl border border-[#F1F5F9] bg-white p-4 shadow-xs transition-all hover:border-indigo-200 hover:shadow-sm sm:px-5"
            >
              {/* Left Details */}
              <div className="flex items-center gap-3.5 min-w-0">
                {/* 40x40 Badge */}
                <Link
                  href={`/students/code-studio/problem-solving?project=${proj.id}&lang=${proj.primaryLang}&name=${encodeURIComponent(proj.name)}`}
                  className={`flex size-10 shrink-0 items-center justify-center rounded-xl border ${badge.bg} ${badge.border} ${badge.text} hover:scale-105 transition-transform cursor-pointer`}
                >
                  <Icon className="size-5" />
                </Link>

                <div className="min-w-0 space-y-1">
                  <Link
                    href={`/students/code-studio/problem-solving?project=${proj.id}&lang=${proj.primaryLang}&name=${encodeURIComponent(proj.name)}`}
                    className="block truncate text-sm font-semibold text-[#0F172A] hover:text-[#4F46E5]"
                  >
                    {proj.name}
                  </Link>

                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    {proj.languages.map((l) => (
                      <span
                        key={l}
                        className="rounded-md bg-[#EEF2FF] px-2 py-0.5 text-[11px] font-medium text-[#3546CA]"
                      >
                        {l}
                      </span>
                    ))}
                    <span className="text-[#94A3B8]">•</span>
                    <span className="text-[11px] text-[#94A3B8]">
                      {proj.editedAt}
                    </span>
                  </div>
                </div>
              </div>

              {/* Right: Collaborators & Menu */}
              <div className="flex shrink-0 items-center gap-3">
                {/* Avatar Stack */}
                <div className="flex items-center -space-x-2">
                  {proj.collaborators.map((c, i) => (
                    <div
                      key={c.name}
                      title={c.name}
                      className="flex size-6 items-center justify-center rounded-full border-2 border-white bg-slate-200 text-[9px] font-bold text-slate-700 shadow-2xs"
                    >
                      {c.initials}
                    </div>
                  ))}
                  {proj.extraCollaboratorsCount && proj.extraCollaboratorsCount > 0 && (
                    <div className="flex size-6 items-center justify-center rounded-full border-2 border-white bg-[#E0E7FF] text-[9px] font-bold text-[#4F46E5] shadow-2xs">
                      +{proj.extraCollaboratorsCount}
                    </div>
                  )}
                </div>

                {/* Actions Button */}
                <button
                  type="button"
                  onClick={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    handleCopyProjectLink(proj.name, proj.id);
                  }}
                  className="rounded-lg p-1.5 text-[#94A3B8] transition-colors hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
                  title="Copy share link"
                  aria-label="Project actions"
                >
                  <MoreVertical className="size-4" />
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

