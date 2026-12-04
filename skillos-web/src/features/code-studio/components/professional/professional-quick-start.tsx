"use client";

import Link from "next/link";
import {
  LayoutTemplate,
  UserPlus,
  GitBranch,
  Code2,
  ChevronRight,
} from "lucide-react";
import {
  CODE_STUDIO_COLLABORATORS_PATH,
  CODE_STUDIO_PROBLEM_SOLVING_PATH,
  problemSolvingPath,
} from "@/lib/routes";

interface ProfessionalQuickStartProps {
  onImportGithub?: () => void;
}

/**
 * Working Professional Quick Start Column
 * Matches Figma Frame #452:1203
 */
export function ProfessionalQuickStart({
  onImportGithub,
}: ProfessionalQuickStartProps) {
  const quickStartItems = [
    {
      id: "template",
      title: "Start from a Template",
      description: "Kickstart your project with ready-to-use code templates.",
      href: problemSolvingPath({ mode: "template" }),
      icon: LayoutTemplate,
    },
    {
      id: "invite",
      title: "Join via Invite Link",
      description: "Collaborate on projects with your team in real time.",
      href: CODE_STUDIO_COLLABORATORS_PATH,
      icon: UserPlus,
    },
    {
      id: "github",
      title: "Import from GitHub",
      description: "Bring your existing repositories and continue coding seamlessly.",
      href: "#import-github",
      icon: GitBranch,
      onClick: (e: React.MouseEvent) => {
        e.preventDefault();
        onImportGithub?.();
      },
    },
    {
      id: "practice",
      title: "Try a Practice Problem",
      description: "Sharpen your coding skills with hands-on challenges.",
      href: CODE_STUDIO_PROBLEM_SOLVING_PATH,
      icon: Code2,
    },
  ];

  return (
    <div className="space-y-3.5">
      <div className="flex items-center justify-between">
        <h2 className="text-base font-bold text-[#0F172A]">
          Quick Start
        </h2>
      </div>

      <div className="space-y-3">
        {quickStartItems.map((item) => {
          const Icon = item.icon;

          return (
            <Link
              key={item.id}
              href={item.href}
              onClick={item.onClick}
              className="group flex min-h-[66px] items-center justify-between gap-4 rounded-2xl border border-[#F1F5F9] bg-white p-4 shadow-xs transition-all hover:border-indigo-200 hover:shadow-sm sm:px-5 cursor-pointer"
            >
              {/* Left: 36x36 Icon + Text */}
              <div className="flex items-center gap-3.5 min-w-0">
                <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-[#313D9D] text-white shadow-2xs transition-transform group-hover:scale-105">
                  <Icon className="size-4.5" />
                </div>

                <div className="min-w-0 space-y-0.5">
                  <h3 className="truncate text-xs font-semibold text-[#1E293B] group-hover:text-[#313D9D] sm:text-sm">
                    {item.title}
                  </h3>
                  <p className="text-[11px] text-[#94A3B8] sm:text-xs">
                    {item.description}
                  </p>
                </div>
              </div>

              {/* Right Chevron */}
              <div className="shrink-0 text-slate-400 group-hover:text-[#313D9D]">
                <ChevronRight className="size-4.5 transition-transform group-hover:translate-x-0.5" />
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}

