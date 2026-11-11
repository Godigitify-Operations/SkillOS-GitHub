"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ThumbsUp,
  ThumbsDown,
  MessageSquare,
  Bookmark,
  Share2,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import type { ProblemDetail } from "../../types/problem-solving";

interface Props {
  problem: ProblemDetail;
}

/**
 * Problem Description Panel matching Figma Frame #452:1752 / Node #452:1923:
 * - Dark Theme (#121025) with border (#211E3F)
 * - Header Bar with Breadcrumb Path, embedded Prev/Next Navigation, and Bookmark
 * - Heading, Difficulty Badge ("Easy" in #22C55E), and Topic Tags in #A491FF
 * - Formatted Examples & Constraints with mathematical notation
 * - Interactive Footer with Like, Dislike, Comments, Bookmark, and Share
 */
function FormattedText({ text }: { text: string }) {
  const parts = text.split(/(`[^`]+`|\*\*[^*]+\*\*|\*[^*]+\*)/g);

  return (
    <span>
      {parts.map((part, i) => {
        if (part.startsWith("`") && part.endsWith("`")) {
          return (
            <code
              key={i}
              className="mx-0.5 inline-block rounded-md border border-[#372E68] bg-[#241E47] px-1.5 py-0.5 font-mono text-[13px] sm:text-[14px] font-medium text-slate-100 shadow-2xs"
            >
              {part.slice(1, -1)}
            </code>
          );
        }
        if (part.startsWith("**") && part.endsWith("**")) {
          return (
            <strong key={i} className="font-bold text-white">
              {part.slice(2, -2)}
            </strong>
          );
        }
        if (part.startsWith("*") && part.endsWith("*")) {
          return (
            <span key={i} className="italic text-slate-100">
              {part.slice(1, -1)}
            </span>
          );
        }
        return <span key={i}>{part}</span>;
      })}
    </span>
  );
}

export function ProblemDescriptionPanel({ problem }: Props) {
  const [likes, setLikes] = useState(problem.likesCount);
  const [userLiked, setUserLiked] = useState(false);
  const [isBookmarked, setIsBookmarked] = useState(false);

  const handleToggleLike = () => {
    if (userLiked) {
      setLikes((prev) => prev - 1);
      setUserLiked(false);
    } else {
      setLikes((prev) => prev + 1);
      setUserLiked(true);
    }
  };

  return (
    <div className="flex h-full min-h-0 flex-col overflow-hidden rounded-xl border border-[#211E3F] bg-[#121025] text-slate-200 shadow-xl">
      {/* 1. Panel Header Bar with Breadcrumbs & embedded Prev/Next controls */}
      <div className="flex h-11 shrink-0 items-center justify-between border-b border-[#211E3F] bg-[#16132D] px-4 sm:px-5">
        {/* Breadcrumb path */}
        <div className="flex items-center gap-1.5 text-xs text-slate-400">
          <Link
            href="/students/code-studio"
            className="hover:text-slate-200 transition-colors cursor-pointer"
          >
            Problems
          </Link>
          <ChevronRight className="size-3 text-slate-600" />
          <span className="hover:text-slate-200 transition-colors cursor-pointer">Arrays</span>
          <ChevronRight className="size-3 text-slate-600" />
          <span className="font-semibold text-slate-200">{problem.title.replace(/^\d+\.\s*/, "")}</span>
        </div>

        {/* Right Actions: Prev & Next Navigation + Bookmark */}
        <div className="flex items-center gap-2 sm:gap-2.5">
          {/* Prev / Next navigation */}
          <div className="flex items-center gap-1">
            <button
              type="button"
              className="inline-flex h-7 items-center gap-1 rounded-md border border-[#2B2554] bg-[#1B1739] px-2 text-xs font-medium text-slate-300 hover:bg-[#25204D] hover:text-white transition-colors cursor-pointer"
              title="Previous Problem"
            >
              <ChevronLeft className="size-3" />
              <span className="hidden sm:inline">Prev</span>
            </button>
            <button
              type="button"
              className="inline-flex h-7 items-center gap-1 rounded-md border border-[#2B2554] bg-[#1B1739] px-2 text-xs font-medium text-slate-300 hover:bg-[#25204D] hover:text-white transition-colors cursor-pointer"
              title="Next Problem"
            >
              <span className="hidden sm:inline">Next</span>
              <ChevronRight className="size-3" />
            </button>
          </div>

          <div className="h-4 w-[1px] bg-[#2B2554]" />

          {/* Bookmark toggle */}
          <button
            type="button"
            onClick={() => setIsBookmarked(!isBookmarked)}
            className={`p-1.5 rounded-md transition-colors hover:bg-[#211C44] hover:text-white cursor-pointer ${
              isBookmarked ? "text-amber-400" : "text-slate-400"
            }`}
            aria-label="Bookmark problem"
            title={isBookmarked ? "Remove Bookmark" : "Bookmark Problem"}
          >
            <Bookmark className="size-4" />
          </button>
        </div>
      </div>

      {/* 2. Scrollable Problem Content (#452:1939) - Pinned Box with Independent Scroll */}
      <div className="flex-1 min-h-0 overflow-y-auto p-5 sm:p-6 space-y-6 custom-dark-scrollbar">
        {/* Title, Difficulty Badge, & Tags */}
        <div className="space-y-3">
          <h1 className="text-xl font-bold tracking-tight text-white sm:text-2xl">
            {problem.title}
          </h1>

          <div className="flex flex-wrap items-center gap-2">
            {/* Easy Badge */}
            <span className="inline-flex items-center rounded-full border border-[#165337] bg-[#123326] px-2.5 py-0.5 text-xs font-semibold text-[#22C55E]">
              {problem.difficulty}
            </span>

            {/* Tags */}
            {problem.tags.map((tag) => (
              <span
                key={tag}
                className="inline-flex items-center rounded-full border border-[#342C67] bg-[#211C44] px-2.5 py-0.5 text-xs font-medium text-[#B8A6FF]"
              >
                {tag}
              </span>
            ))}
          </div>
        </div>

        {/* Problem Statement Body with enhanced font size & highlighted terms */}
        <div className="space-y-4 text-[14.5px] sm:text-[15.5px] leading-relaxed sm:leading-7 text-[#E2E8F0]">
          {problem.description.map((paragraph, idx) => (
            <p key={idx}>
              <FormattedText text={paragraph} />
            </p>
          ))}
        </div>

        {/* Examples Section */}
        <div className="space-y-5 pt-1">
          {problem.examples.map((example) => (
            <div key={example.id} className="space-y-2">
              <h2 className="text-sm sm:text-base font-bold text-white">
                Example {example.id}:
              </h2>
              <div className="rounded-xl border border-[#27214E] bg-[#16132D] p-4 text-[13px] sm:text-sm space-y-2.5 text-slate-200">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-bold text-white font-sans text-[13px] sm:text-sm">Input:</span>
                  <code className="rounded-md border border-[#362E67] bg-[#221C46] px-2 py-0.5 font-mono text-[13px] sm:text-sm text-slate-100">
                    {example.input}
                  </code>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-bold text-white font-sans text-[13px] sm:text-sm">Output:</span>
                  <code className="rounded-md border border-[#362E67] bg-[#221C46] px-2 py-0.5 font-mono text-[13px] sm:text-sm text-slate-100">
                    {example.output}
                  </code>
                </div>
                {example.explanation && (
                  <div className="pt-1 text-[13px] sm:text-sm font-sans text-slate-300 leading-relaxed">
                    <span className="block font-bold text-white mb-1">Explanation:</span>
                    <FormattedText text={example.explanation} />
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>

        {/* Constraints Section */}
        <div className="space-y-3 pt-2">
          <h2 className="text-sm sm:text-base font-bold text-white">Constraints:</h2>
          <ul className="list-disc space-y-2.5 pl-5 text-[13px] sm:text-sm text-[#D1D5DB]">
            {problem.constraints.map((constraint, idx) => (
              <li key={idx} className="leading-relaxed">
                <FormattedText text={constraint} />
              </li>
            ))}
          </ul>
        </div>
      </div>

      {/* 3. Problem Footer Actions (#452:1996) */}
      <div className="flex h-11 shrink-0 items-center justify-between border-t border-[#211E3F] bg-[#141228] px-4 sm:px-5 text-xs text-slate-400">
        {/* Left: Like / Dislike / Comments */}
        <div className="flex items-center gap-3 sm:gap-4">
          <button
            type="button"
            onClick={handleToggleLike}
            className={`inline-flex items-center gap-1.5 rounded-md px-1.5 py-1 transition-colors hover:bg-[#1E1B38] cursor-pointer ${
              userLiked ? "text-emerald-400 font-semibold" : "hover:text-slate-200"
            }`}
          >
            <ThumbsUp className="size-3.5" />
            <span>{likes}</span>
          </button>

          <button
            type="button"
            className="inline-flex items-center gap-1 rounded-md px-1.5 py-1 transition-colors hover:bg-[#1E1B38] hover:text-slate-200 cursor-pointer"
          >
            <ThumbsDown className="size-3.5" />
          </button>

          <button
            type="button"
            className="inline-flex items-center gap-1.5 rounded-md px-1.5 py-1 transition-colors hover:bg-[#1E1B38] hover:text-slate-200 cursor-pointer"
          >
            <MessageSquare className="size-3.5" />
            <span>{problem.commentsCount}</span>
          </button>
        </div>

        {/* Right: Share */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            className="rounded-md p-1.5 text-slate-400 hover:bg-[#1E1B38] hover:text-white transition-colors cursor-pointer"
            aria-label="Share problem"
          >
            <Share2 className="size-4" />
          </button>
        </div>
      </div>
    </div>
  );
}

