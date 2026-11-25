"use client";

import { useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import {
  ThumbsUp,
  ThumbsDown,
  MessageSquare,
  Bookmark,
  Share2,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import type { ProblemDetail } from "@/features/code-studio/types/problem-solving";
import { STUDENT_CODE_STUDIO_PATH } from "@/lib/routes";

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
              className="mx-0.5 inline-block rounded-md border border-studio-control-border bg-studio-control px-1.5 py-0.5 font-mono text-xs sm:text-[13px] font-medium text-slate-100 shadow-2xs"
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
      toast.info("Like removed");
    } else {
      setLikes((prev) => prev + 1);
      setUserLiked(true);
      toast.success("Thanks for your upvote!");
    }
  };

  const handleToggleBookmark = () => {
    setIsBookmarked((prev) => {
      const next = !prev;
      if (next) {
        toast.success("Problem saved to bookmarks");
      } else {
        toast.info("Problem removed from bookmarks");
      }
      return next;
    });
  };

  const handleShare = () => {
    if (typeof window !== "undefined") {
      navigator.clipboard?.writeText(window.location.href);
    }
    toast.success("Problem link copied to clipboard!");
  };

  const handlePrevProblem = () => {
    toast.info("Showing previous problem");
  };

  const handleNextProblem = () => {
    toast.info("Showing next problem");
  };

  return (
    <div className="flex h-full min-h-0 flex-col overflow-hidden rounded-xl border border-studio-panel-border bg-studio-card text-slate-200 shadow-xl">
      {/* 1. Panel Header Bar with Back Button, Breadcrumbs & embedded Prev/Next controls */}
      <div className="flex h-11 shrink-0 items-center justify-between border-b border-studio-panel-border bg-studio-card-header px-3 sm:px-4">
        {/* Left: Back button & Breadcrumb path */}
        <div className="flex items-center gap-2 text-xs text-slate-400 min-w-0">
          <Link
            href={STUDENT_CODE_STUDIO_PATH}
            className="inline-flex h-7 items-center gap-1.5 rounded-md border border-studio-control-border bg-studio-control px-2.5 text-xs font-medium text-slate-300 hover:bg-studio-control-hover hover:text-white transition-colors cursor-pointer shrink-0 shadow-2xs"
            title="Back to Code Studio"
            aria-label="Back to Code Studio"
          >
            <ChevronLeft className="size-3.5" />
            <span>Back</span>
          </Link>

          <div className="h-3.5 w-px bg-studio-control-border shrink-0" />

          {/* Breadcrumb path */}
          <div className="flex items-center gap-1.5 truncate">
            <Link
              href={STUDENT_CODE_STUDIO_PATH}
              className="text-slate-400 hover:text-slate-200 transition-colors"
              title="All Problems"
            >
              Problems
            </Link>
            <ChevronRight className="size-3 text-slate-600 shrink-0" />
            <span className="text-slate-400">Arrays</span>
            <ChevronRight className="size-3 text-slate-600 shrink-0" />
            <span className="font-semibold text-slate-200 truncate">{problem.title.replace(/^\d+\.\s*/, "")}</span>
          </div>
        </div>

        {/* Right Actions: Prev & Next Navigation + Bookmark */}
        <div className="flex items-center gap-2 sm:gap-2.5">
          {/* Prev / Next navigation */}
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={handlePrevProblem}
              className="inline-flex h-7 items-center gap-1 rounded-md border border-studio-control-border bg-studio-control px-2 text-xs font-medium text-slate-300 hover:bg-studio-control-hover hover:text-white transition-colors cursor-pointer"
              title="Previous Problem"
            >
              <ChevronLeft className="size-3" />
              <span className="hidden sm:inline">Prev</span>
            </button>
            <button
              type="button"
              onClick={handleNextProblem}
              className="inline-flex h-7 items-center gap-1 rounded-md border border-studio-control-border bg-studio-control px-2 text-xs font-medium text-slate-300 hover:bg-studio-control-hover hover:text-white transition-colors cursor-pointer"
              title="Next Problem"
            >
              <span className="hidden sm:inline">Next</span>
              <ChevronRight className="size-3" />
            </button>
          </div>

          <div className="h-4 w-[1px] bg-studio-control-border" />

          {/* Bookmark toggle */}
          <button
            type="button"
            onClick={handleToggleBookmark}
            className={`p-1.5 rounded-md transition-colors hover:bg-studio-control-hover hover:text-white cursor-pointer ${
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
            <span className="inline-flex items-center rounded-full border border-emerald-800/80 bg-emerald-950/70 px-2.5 py-0.5 text-xs font-semibold text-emerald-400">
              {problem.difficulty}
            </span>

            {/* Tags */}
            {problem.tags.map((tag) => (
              <span
                key={tag}
                className="inline-flex items-center rounded-full border border-studio-control-border bg-studio-control px-2.5 py-0.5 text-xs font-medium text-studio-accent-purple"
              >
                {tag}
              </span>
            ))}
          </div>
        </div>

        {/* Problem Statement Body with refined font size & highlighted terms */}
        <div className="space-y-3.5 text-[13.5px] sm:text-sm leading-relaxed text-slate-200">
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
              <div className="rounded-xl border border-studio-control-border bg-studio-card-header p-4 text-[13px] sm:text-sm space-y-2.5 text-slate-200">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-bold text-white font-sans text-[13px] sm:text-sm">Input:</span>
                  <code className="rounded-md border border-studio-control-border bg-studio-control px-2 py-0.5 font-mono text-[13px] sm:text-sm text-slate-100">
                    {example.input}
                  </code>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-bold text-white font-sans text-[13px] sm:text-sm">Output:</span>
                  <code className="rounded-md border border-studio-control-border bg-studio-control px-2 py-0.5 font-mono text-[13px] sm:text-sm text-slate-100">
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
          <ul className="list-disc space-y-2.5 pl-5 text-[13px] sm:text-sm text-slate-300">
            {problem.constraints.map((constraint, idx) => (
              <li key={idx} className="leading-relaxed">
                <FormattedText text={constraint} />
              </li>
            ))}
          </ul>
        </div>
      </div>

      {/* 3. Problem Footer Actions (#452:1996) */}
      <div className="flex h-11 shrink-0 items-center justify-between border-t border-studio-panel-border bg-studio-panel px-4 sm:px-5 text-xs text-slate-400">
        {/* Left: Like / Dislike / Comments */}
        <div className="flex items-center gap-3 sm:gap-4">
          <button
            type="button"
            onClick={handleToggleLike}
            className={`inline-flex items-center gap-1.5 rounded-md px-1.5 py-1 transition-colors hover:bg-studio-control-hover cursor-pointer ${
              userLiked ? "text-emerald-400 font-semibold" : "hover:text-slate-200"
            }`}
          >
            <ThumbsUp className="size-3.5" />
            <span>{likes}</span>
          </button>

          <button
            type="button"
            className="inline-flex items-center gap-1 rounded-md px-1.5 py-1 transition-colors hover:bg-studio-control-hover hover:text-slate-200 cursor-pointer"
          >
            <ThumbsDown className="size-3.5" />
          </button>

          <button
            type="button"
            className="inline-flex items-center gap-1.5 rounded-md px-1.5 py-1 transition-colors hover:bg-studio-control-hover hover:text-slate-200 cursor-pointer"
          >
            <MessageSquare className="size-3.5" />
            <span>{problem.commentsCount}</span>
          </button>
        </div>

        {/* Right: Share */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleShare}
            className="rounded-md p-1.5 text-slate-400 hover:bg-studio-control-hover hover:text-white transition-colors cursor-pointer"
            aria-label="Share problem"
            title="Share problem"
          >
            <Share2 className="size-4" />
          </button>
        </div>
      </div>
    </div>
  );
}

