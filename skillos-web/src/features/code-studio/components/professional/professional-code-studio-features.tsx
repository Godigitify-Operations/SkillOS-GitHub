"use client";

import Link from "next/link";
import { FileCode2, Target, Bot } from "lucide-react";
import { CODE_STUDIO_PROBLEM_SOLVING_PATH, problemSolvingPath } from "@/lib/routes";

/**
 * Working Professional 3 Top Feature Cards
 * Matches Figma Frame #452:1080
 */
export function ProfessionalCodeStudioFeatures() {
  const cards = [
    {
      id: "editor",
      title: "Code Editor",
      subtitle: "Write and run code in 50+ languages",
      href: problemSolvingPath({ mode: "editor" }),
      icon: FileCode2,
      iconColor: "text-[#4F46E5]",
    },
    {
      id: "practice",
      title: "Practice Problems",
      subtitle: "Sharpen your coding skills hands-on practice",
      href: CODE_STUDIO_PROBLEM_SOLVING_PATH,
      icon: Target,
      iconColor: "text-[#4F46E5]",
    },
    {
      id: "ai",
      title: "AI Assistant",
      subtitle: "Get AI help, explain, debug & optimize",
      href: problemSolvingPath({ ai: "true" }),
      icon: Bot,
      iconColor: "text-[#4F46E5]",
    },
  ];

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {cards.map((card) => {
        const Icon = card.icon;

        return (
          <Link
            key={card.id}
            href={card.href}
            className="group flex h-[69px] items-center rounded-2xl border border-[#F1F5F9] bg-white px-3 shadow-xs transition-all hover:border-[#4F46E5]/40 hover:shadow-md"
          >
            {/* 48x48 Icon Badge (#452:1082) */}
            <div className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-[#EEF2FF] transition-transform group-hover:scale-105">
              <Icon className={`size-6 ${card.iconColor}`} />
            </div>

            {/* Text Information (#452:1085) */}
            <div className="ml-3.5 flex flex-col justify-center overflow-hidden">
              <h2 className="text-sm font-bold text-[#0F172A] group-hover:text-[#4F46E5]">
                {card.title}
              </h2>
              <p className="truncate text-xs text-[#94A3B8]">
                {card.subtitle}
              </p>
            </div>
          </Link>
        );
      })}
    </div>
  );
}

