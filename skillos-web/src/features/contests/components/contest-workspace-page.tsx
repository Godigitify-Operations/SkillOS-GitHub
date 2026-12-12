"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import dynamic from "next/dynamic";
import { ArrowLeft, Check, ChevronDown, Code2, Loader2, X } from "lucide-react";
import { FaJava } from "react-icons/fa";
import {
  SiC,
  SiCplusplus,
  SiGo,
  SiJavascript,
  SiPython,
  SiRust,
  SiTypescript,
} from "react-icons/si";
import { toast } from "sonner";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { StudentPortalShell } from "@/components/layout/student-portal-shell";
import { STUDENT_CONTESTS_PATH } from "@/lib/routes";
import { api } from "@/api/client";
import { useLearnerContestDetailQuery } from "../hooks/use-learner-contests";
import type {
  LearnerContestProblem,
  RunContestSampleResult,
} from "@/services/learner-contests-api";

const MonacoEditor = dynamic(() => import("@monaco-editor/react"), {
  ssr: false,
  loading: () => (
    <div className="flex h-full min-h-[460px] items-center justify-center bg-[#0F1429] font-mono text-xs text-[#A7B7FF]">
      Loading code editor...
    </div>
  ),
});

function LanguageIcon({
  language,
  className = "size-4 shrink-0",
}: {
  language: string;
  className?: string;
}) {
  switch (language.toLowerCase()) {
    case "python":
    case "python3":
      return <SiPython className={`${className} text-[#FBBF24]`} aria-hidden="true" />;
    case "cpp":
    case "c++":
      return <SiCplusplus className={`${className} text-[#60A5FA]`} aria-hidden="true" />;
    case "java":
      return <FaJava className={`${className} text-[#F97316]`} aria-hidden="true" />;
    case "go":
    case "golang":
      return <SiGo className={`${className} text-[#22D3EE]`} aria-hidden="true" />;
    case "ts":
    case "typescript":
      return <SiTypescript className={`${className} text-[#3B82F6]`} aria-hidden="true" />;
    case "js":
    case "javascript":
      return <SiJavascript className={`${className} text-[#FACC15]`} aria-hidden="true" />;
    case "rust":
      return <SiRust className={`${className} text-[#FB923C]`} aria-hidden="true" />;
    case "c":
      return <SiC className={`${className} text-[#93C5FD]`} aria-hidden="true" />;
    default:
      return <Code2 className={`${className} text-[#A7B7FF]`} aria-hidden="true" />;
  }
}

type QuestionStatus = "unvisited" | "visited" | "answered" | "review";

function getStarterCode(language: string): string {
  switch (language.toLowerCase()) {
    case "cpp":
    case "c++":
      return `#include <bits/stdc++.h>\nusing namespace std;\n\nint main() {\n    // Write your solution here\n    return 0;\n}`;
    case "java":
      return `import java.util.*;\n\npublic class Main {\n    public static void main(String[] args) {\n        // Write your solution here\n    }\n}`;
    case "javascript":
    case "js":
      return `function solve() {\n  // Write your solution here\n}\n\nsolve();`;
    case "typescript":
    case "ts":
      return `function solve(): void {\n  // Write your solution here\n}\n\nsolve();`;
    case "go":
      return `package main\n\nfunc main() {\n\t// Write your solution here\n}`;
    default:
      return `def solve():\n    # Write your solution here\n    pass\n\nif __name__ == "__main__":\n    solve()`;
  }
}

function toMonacoLanguage(language: string): string {
  switch (language.toLowerCase()) {
    case "python3":
    case "python":
      return "python";
    case "cpp":
    case "c++":
      return "cpp";
    case "js":
    case "javascript":
      return "javascript";
    case "ts":
    case "typescript":
      return "typescript";
    case "java":
      return "java";
    case "go":
      return "go";
    default:
      return "python";
  }
}

function formatLanguageDisplay(lang: string): string {
  switch (lang.toLowerCase()) {
    case "python":
    case "python3":
      return "Python 3";
    case "cpp":
    case "c++":
      return "C++";
    case "java":
      return "Java";
    case "js":
    case "javascript":
      return "JavaScript";
    case "ts":
    case "typescript":
      return "TypeScript";
    case "go":
      return "Go";
    default:
      return lang;
  }
}

interface NetworkConnectionInfo extends EventTarget {
  downlink?: number;
  effectiveType?: string;
}

function getNetworkSignal(): { bars: number; label: string } {
  if (typeof navigator === "undefined") {
    return { bars: 4, label: "Network: Online" };
  }
  if (!navigator.onLine) {
    return { bars: 0, label: "Network: Offline" };
  }
  const conn = (navigator as Navigator & { connection?: NetworkConnectionInfo })
    .connection;
  if (!conn) {
    return { bars: 4, label: "Network: Online" };
  }

  let bars = 4;
  if (conn.downlink !== undefined) {
    if (conn.downlink >= 5) bars = 4;
    else if (conn.downlink >= 2) bars = 3;
    else if (conn.downlink >= 0.5) bars = 2;
    else bars = 1;
  } else if (conn.effectiveType) {
    if (conn.effectiveType === "4g") bars = 4;
    else if (conn.effectiveType === "3g") bars = 3;
    else if (conn.effectiveType === "2g") bars = 2;
    else bars = 1;
  }

  const speedText =
    conn.downlink !== undefined ? `${conn.downlink.toFixed(1)} Mbps` : "Connected";
  const typeText = conn.effectiveType ? ` • ${conn.effectiveType.toUpperCase()}` : "";
  return { bars, label: `Network: ${speedText}${typeText}` };
}

function ProctorCamPreview() {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [camActive, setCamActive] = useState(false);
  const [networkSignal, setNetworkSignal] = useState<{
    bars: number;
    label: string;
  }>({ bars: 4, label: "Network: Checking..." });

  useEffect(() => {
    const updateSignal = () => setNetworkSignal(getNetworkSignal());
    updateSignal();

    window.addEventListener("online", updateSignal);
    window.addEventListener("offline", updateSignal);

    const conn = (navigator as Navigator & { connection?: NetworkConnectionInfo })
      .connection;
    conn?.addEventListener?.("change", updateSignal);

    return () => {
      window.removeEventListener("online", updateSignal);
      window.removeEventListener("offline", updateSignal);
      conn?.removeEventListener?.("change", updateSignal);
    };
  }, []);

  useEffect(() => {
    let stream: MediaStream | null = null;
    let active = true;

    if (navigator.mediaDevices?.getUserMedia) {
      navigator.mediaDevices
        .getUserMedia({ video: true, audio: false })
        .then((mediaStream) => {
          if (!active) {
            mediaStream.getTracks().forEach((t) => t.stop());
            return;
          }
          stream = mediaStream;
          if (videoRef.current) {
            videoRef.current.srcObject = mediaStream;
          }
          setCamActive(true);
        })
        .catch(() => {
          setCamActive(false);
        });
    }

    return () => {
      active = false;
      stream?.getTracks().forEach((t) => t.stop());
    };
  }, []);

  const activeColor =
    networkSignal.bars >= 3
      ? "bg-[#16A34A]"
      : networkSignal.bars === 2
        ? "bg-[#FBBF24]"
        : "bg-[#EF4444]";

  const barHeights = ["h-[5px]", "h-[8px]", "h-[11px]", "h-[14px]"] as const;

  return (
    <div className="relative h-[112px] w-full overflow-hidden rounded-[12px] border border-[#E2E8F0] bg-[#0F1429]">
      <video
        ref={videoRef}
        autoPlay
        muted
        playsInline
        className={`size-full object-cover ${camActive ? "opacity-100" : "opacity-0"}`}
      />

      <div className="absolute left-[5px] top-[5px] inline-flex items-center gap-1 rounded-full bg-[#0F1429]/80 px-2 py-0.5">
        <span
          className={`size-2 rounded-full ${camActive ? "bg-[#16A34A]" : "bg-[#FBBF24]"}`}
          aria-hidden="true"
        />
        <span className="text-[11px] font-medium leading-[14px] text-white">
          Proctor Cam
        </span>
      </div>

      <div
        title={networkSignal.label}
        aria-label={networkSignal.label}
        className="absolute bottom-[6px] left-[6px] flex items-end gap-[2px] rounded bg-[#0F1429]/70 px-1.5 py-1"
      >
        {barHeights.map((heightClass, index) => (
          <span
            key={heightClass}
            className={`w-[4px] rounded-[6px] transition-colors ${heightClass} ${
              index < networkSignal.bars ? activeColor : "bg-[#475569]/60"
            }`}
          />
        ))}
      </div>
    </div>
  );
}

const FALLBACK_PROBLEMS: LearnerContestProblem[] = [
  {
    id: "p1",
    code: "P1",
    title: "Count Characters in a Word",
    difficulty: "EASY",
    points: 100,
    testCasesCount: 10,
    hiddenCasesCount: 5,
    tags: ["Strings"],
  },
];

export function ContestWorkspacePage({ slug }: { slug: string }) {
  const router = useRouter();
  const detailQuery = useLearnerContestDetailQuery(slug);
  const contest = detailQuery.data;

  const problems = useMemo<LearnerContestProblem[]>(() => {
    if (contest?.problems && contest.problems.length > 0) {
      return contest.problems;
    }
    return FALLBACK_PROBLEMS;
  }, [contest]);

  const availableLanguages = useMemo(() => {
    if (contest?.languages && contest.languages.length > 0) {
      return contest.languages;
    }
    return ["python", "cpp", "java", "javascript"];
  }, [contest]);

  const [currentIdx, setCurrentIdx] = useState(0);
  const [languageByProblem, setLanguageByProblem] = useState<
    Record<string, string>
  >({});
  const [codeByProblem, setCodeByProblem] = useState<Record<string, string>>({});
  const [statusByProblem, setStatusByProblem] = useState<
    Record<string, QuestionStatus>
  >({});
  const [isExpanded, setIsExpanded] = useState(false);
  const [isRunning, setIsRunning] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isFinishing, setIsFinishing] = useState(false);
  const [runResultByProblem, setRunResultByProblem] = useState<
    Record<string, RunContestSampleResult | null>
  >({});
  const [runErrorByProblem, setRunErrorByProblem] = useState<
    Record<string, string | null>
  >({});

  const safeIdx = Math.min(currentIdx, Math.max(0, problems.length - 1));
  const currentProblem = problems[safeIdx];
  const defaultLanguage = availableLanguages[0] || "python";
  const selectedLanguage =
    languageByProblem[currentProblem.id] ?? defaultLanguage;
  const currentCode =
    codeByProblem[currentProblem.id] ?? getStarterCode(selectedLanguage);

  const legendCounts = useMemo(() => {
    let answered = 0;
    let visited = 0;
    let review = 0;
    let unvisited = 0;

    problems.forEach((p, idx) => {
      const st =
        statusByProblem[p.id] ?? (idx === safeIdx ? "visited" : "unvisited");
      if (st === "answered") answered += 1;
      else if (st === "review") review += 1;
      else if (st === "visited") visited += 1;
      else unvisited += 1;
    });

    return { answered, visited, review, unvisited };
  }, [problems, statusByProblem, safeIdx]);

  const handleSelectProblem = (idx: number) => {
    const prevProblem = problems[safeIdx];
    setStatusByProblem((prev) => ({
      ...prev,
      [prevProblem.id]: prev[prevProblem.id] ?? "visited",
      [problems[idx].id]: prev[problems[idx].id] ?? "visited",
    }));
    setCurrentIdx(idx);
  };

  const handleLanguageChange = (nextLang: string) => {
    const prevLang = languageByProblem[currentProblem.id] ?? defaultLanguage;
    setLanguageByProblem((prev) => ({
      ...prev,
      [currentProblem.id]: nextLang,
    }));
    const existingCode = codeByProblem[currentProblem.id];
    if (!existingCode || existingCode.trim() === getStarterCode(prevLang).trim()) {
      setCodeByProblem((prev) => ({
        ...prev,
        [currentProblem.id]: getStarterCode(nextLang),
      }));
    }
  };

  const handleRunCode = async () => {
    setStatusByProblem((prev) => ({
      ...prev,
      [currentProblem.id]: prev[currentProblem.id] ?? "visited",
    }));
    setIsRunning(true);
    setRunErrorByProblem((prev) => ({ ...prev, [currentProblem.id]: null }));
    try {
      const res = await api.learnerContests.runSample(slug, {
        problemCode: currentProblem.code,
        language: selectedLanguage,
        sourceCode: currentCode,
        contestId: contest?.id,
      });
      setRunResultByProblem((prev) => ({
        ...prev,
        [currentProblem.id]: res.data,
      }));
      if (res.data.passedCount === res.data.totalCount) {
        toast.success(
          `${res.data.verdict}: ${res.data.passedCount}/${res.data.totalCount} sample test cases passed (${res.data.maxRuntimeMs} ms).`,
        );
      } else {
        toast.error(
          `${res.data.verdict}: ${res.data.passedCount}/${res.data.totalCount} sample test cases passed.`,
        );
      }
    } catch (error) {
      const msg =
        error instanceof Error && error.message
          ? error.message
          : "Unable to run code against JudgeBox.";
      setRunErrorByProblem((prev) => ({ ...prev, [currentProblem.id]: msg }));
      toast.error(msg);
    } finally {
      setIsRunning(false);
    }
  };

  const handleSubmitCurrent = async () => {
    setIsSubmitting(true);
    try {
      await api.learnerContests.submitSolution(slug, {
        problemCode: currentProblem.code,
        language: selectedLanguage,
        sourceCode: currentCode,
        contestId: contest?.id,
      });
      setStatusByProblem((prev) => ({
        ...prev,
        [currentProblem.id]: "answered",
      }));
      toast.success(`Solution submitted for ${currentProblem.title}`);
    } catch (error) {
      const msg =
        error instanceof Error && error.message
          ? error.message
          : "Submission saved locally (contest is not live yet).";
      toast.info(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleClearResponse = () => {
    setCodeByProblem((prev) => ({
      ...prev,
      [currentProblem.id]: getStarterCode(selectedLanguage),
    }));
    setStatusByProblem((prev) => ({
      ...prev,
      [currentProblem.id]: "visited",
    }));
  };

  const handleMarkForReview = () => {
    setStatusByProblem((prev) => ({
      ...prev,
      [currentProblem.id]: "review",
    }));
    toast.info(`Question ${safeIdx + 1} marked for review`);
  };

  const handleFinishContest = async () => {
    setIsFinishing(true);
    const unsentProblems = problems.filter((p) => {
      if (statusByProblem[p.id] === "answered") return false;
      const lang = languageByProblem[p.id] ?? defaultLanguage;
      const starterCode = getStarterCode(lang).trim();
      const draft = codeByProblem[p.id]?.trim();
      return Boolean(draft && draft !== starterCode);
    });

    let extraSubmitted = 0;
    for (const p of unsentProblems) {
      const lang = languageByProblem[p.id] ?? defaultLanguage;
      const sourceCode = codeByProblem[p.id] ?? "";
      try {
        await api.learnerContests.submitSolution(slug, {
          problemCode: p.code,
          language: lang,
          sourceCode,
          contestId: contest?.id,
        });
        extraSubmitted += 1;
      } catch (error) {
        const msg =
          error instanceof Error && error.message
            ? error.message
            : `Failed to submit solution for ${p.title}.`;
        toast.error(msg);
        setIsFinishing(false);
        return;
      }
    }

    const totalAnswered = legendCounts.answered + extraSubmitted;
    const totalUnanswered = Math.max(
      0,
      legendCounts.visited + legendCounts.unvisited - extraSubmitted,
    );

    try {
      window.sessionStorage.setItem(
        `contest-attempt-summary:${slug}`,
        JSON.stringify({
          answered: totalAnswered,
          unanswered: totalUnanswered,
          review: legendCounts.review,
        }),
      );
    } catch {
      // Ignore storage errors
    }
    toast.success("Assessment responses saved!");
    router.push(`/contests/${encodeURIComponent(slug)}/submitted`);
  };

  if (detailQuery.isLoading) {
    return (
      <StudentPortalShell brandHref={STUDENT_CONTESTS_PATH}>
        <div className="min-h-[calc(100vh-84px)] animate-pulse bg-[#F8FAFC] p-6" />
      </StudentPortalShell>
    );
  }

  if (detailQuery.isError || !contest) {
    return (
      <StudentPortalShell brandHref={STUDENT_CONTESTS_PATH}>
        <div className="flex min-h-[calc(100vh-84px)] items-center justify-center bg-[#F8FAFC] p-6">
          <div className="max-w-md rounded-[16px] border border-[#E2E8F0] bg-white p-8 text-center shadow-xs">
            <h1 className="text-[20px] font-semibold text-[#0F172A]">
              Workspace unavailable
            </h1>
            <p className="mt-2 text-[14px] text-[#475569]">
              Could not load the coding workspace for this contest.
            </p>
            <Link
              href={STUDENT_CONTESTS_PATH}
              className="mt-5 inline-flex h-10 items-center gap-2 rounded-[10px] bg-[#3546CA] px-5 text-[13px] font-semibold text-white"
            >
              <ArrowLeft className="size-4" />
              Back to Contests
            </Link>
          </div>
        </div>
      </StudentPortalShell>
    );
  }

  if (contest.status === "completed" || contest.hasSubmitted) {
    return (
      <StudentPortalShell brandHref={STUDENT_CONTESTS_PATH}>
        <div className="flex min-h-[calc(100vh-84px)] items-center justify-center bg-[#F8FAFC] p-6">
          <div className="max-w-md rounded-[16px] border border-[#E2E8F0] bg-white p-8 text-center shadow-xs">
            <h1 className="text-[20px] font-semibold text-[#0F172A]">
              {contest.hasSubmitted ? "Contest Already Submitted" : "Contest Has Ended"}
            </h1>
            <p className="mt-2 text-[14px] text-[#475569]">
              {contest.hasSubmitted
                ? "You have already submitted your responses for this contest."
                : "This contest has ended and is no longer accepting submissions."}
            </p>
            <div className="mt-6 flex items-center justify-center gap-3">
              <Link
                href={STUDENT_CONTESTS_PATH}
                className="inline-flex h-10 items-center gap-2 rounded-[10px] border border-[#E2E8F0] bg-white px-5 text-[13px] font-semibold text-[#0F172A] transition-colors hover:bg-[#F8FAFC]"
              >
                <ArrowLeft className="size-4" />
                Back to Contests
              </Link>
              {contest.hasSubmitted && (
                <Link
                  href={`/contests/${encodeURIComponent(contest.slug)}/score`}
                  className="inline-flex h-10 items-center gap-2 rounded-[10px] bg-[#3546CA] px-5 text-[13px] font-semibold text-white transition-colors hover:bg-[#2c3bb0]"
                >
                  View Score
                </Link>
              )}
            </div>
          </div>
        </div>
      </StudentPortalShell>
    );
  }

  return (
    <StudentPortalShell brandHref={STUDENT_CONTESTS_PATH}>
      <div className="flex min-h-[calc(100vh-84px)] flex-col bg-[#F8FAFC] text-[#0F172A]">
        {/* Main Workspace */}
        <div className="grid flex-1 grid-cols-1 border-t border-[#D0D2D4] lg:grid-cols-12">
          {/* Left Sidebar */}
          <aside className="flex flex-col justify-between gap-6 border-b border-[#E2E8F0] bg-white p-4 lg:col-span-2 lg:border-b-0 lg:border-r">
            <div className="flex flex-col gap-6">
              {/* Questions Grid */}
              <div className="flex flex-col gap-2">
                <span className="text-[12px] font-medium uppercase leading-[16px] tracking-[0.05em] text-[#64748B]">
                  QUESTIONS ({problems.length})
                </span>

                <div className="grid grid-cols-4 gap-2">
                  {problems.map((p, idx) => {
                    const isCurrent = idx === safeIdx;
                    const st =
                      statusByProblem[p.id] ??
                      (isCurrent ? "visited" : "unvisited");

                    let btnClass =
                      "border border-[#E2E8F0] bg-[#F1F5F9] text-[#64748B]";
                    if (isCurrent) {
                      btnClass =
                        "border-2 border-[#3546CA] bg-white text-[#3546CA] shadow-xs";
                    } else if (st === "answered") {
                      btnClass = "bg-[#16A34A] text-white";
                    } else if (st === "review") {
                      btnClass =
                        "border border-[#D6DFFF] bg-[#F3E8FF] text-[#5227FF]";
                    } else if (st === "visited") {
                      btnClass =
                        "border border-[#FBBF24]/40 bg-[#FFCC4D] text-[#0F172A]";
                    }

                    return (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => handleSelectProblem(idx)}
                        className={`flex h-10 items-center justify-center rounded-[10px] text-[14px] font-semibold leading-[20px] transition-colors ${btnClass}`}
                      >
                        {idx + 1}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Status Legend */}
              <div className="flex flex-col gap-2">
                <span className="text-[12px] font-medium uppercase leading-[16px] tracking-[0.05em] text-[#64748B]">
                  STATUS LEGEND
                </span>

                <div className="grid grid-cols-2 gap-2">
                  <div className="flex items-center gap-1.5">
                    <span className="size-[14px] shrink-0 rounded-[5px] border border-[#16A34A]/50 bg-[#16A34A]" />
                    <span className="text-[12px] font-medium leading-[16px] text-[#475569]">
                      Answered ({legendCounts.answered})
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span className="size-[14px] shrink-0 rounded-[5px] bg-[#FFCC4D]" />
                    <span className="text-[12px] font-medium leading-[16px] text-[#475569]">
                      Visited ({legendCounts.visited})
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span className="size-[14px] shrink-0 rounded-[5px] border border-[#D6DFFF] bg-[#F3E8FF]" />
                    <span className="text-[12px] font-medium leading-[16px] text-[#475569]">
                      Review ({legendCounts.review})
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span className="size-[14px] shrink-0 rounded-[5px] border border-[#E2E8F0] bg-[#F1F5F9]" />
                    <span className="text-[12px] font-medium leading-[16px] text-[#475569]">
                      Unvisited ({legendCounts.unvisited})
                    </span>
                  </div>
                </div>
              </div>
            </div>

            <ProctorCamPreview />
          </aside>

          {/* Main Problem + Editor Area */}
          <div className="flex flex-col gap-4 p-4 lg:col-span-10 lg:p-6">
            {/* Sub-header */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <h1 className="text-[20px] font-semibold leading-[28px] tracking-[-0.0075em] text-[#0F172A]">
                  Question {safeIdx + 1}
                </h1>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-[#16A34A]/20 bg-[#E6F7EF] px-3 py-1 text-[12px] font-medium leading-[16px] text-[#0F1F4B]">
                  <img
                    src="/contests/workspace/icon-coding.svg"
                    alt=""
                    className="size-[14px] object-contain"
                  />
                  Hands-on Coding
                </span>
              </div>

              <div className="flex items-center gap-2">
                <span className="inline-flex items-center gap-1 rounded-full border border-[#16A34A]/20 bg-[#E6F7EF] px-3 py-1 text-[12px] font-medium leading-[16px] text-[#0F1F4B]">
                  <img
                    src="/contests/workspace/icon-points.svg"
                    alt=""
                    className="size-4 object-contain"
                  />
                  +{currentProblem.points} Points
                </span>

                <span className="inline-flex items-center gap-1 rounded-full border border-[#EF4444]/30 bg-[#FFF7E6] px-3 py-1 text-[12px] font-medium uppercase leading-[16px] text-[#0F172A]">
                  <img
                    src="/contests/workspace/icon-difficulty.svg"
                    alt=""
                    className="size-[14px] object-contain"
                  />
                  {currentProblem.difficulty}
                </span>
              </div>
            </div>

            {/* Split Pane */}
            <div className="grid flex-1 grid-cols-1 items-stretch gap-5 lg:grid-cols-12">
              {/* Problem Statement Card */}
              <article className="flex flex-col rounded-[16px] border border-[#E2E8F0] bg-white p-6 shadow-[0px_4px_24px_-4px_rgba(15,23,42,0.05)] lg:col-span-5">
                <h2 className="text-[18px] font-semibold leading-[26px] text-[#0F172A]">
                  {currentProblem.title}
                </h2>
                <p className="mt-1.5 whitespace-pre-wrap border-b border-[#E2E8F0] pb-4 text-[14px] font-normal leading-[22px] text-[#475569]">
                  {currentProblem.description?.trim()
                    ? currentProblem.description
                    : currentProblem.tags.length > 0
                      ? `Solve "${currentProblem.title}" (${currentProblem.tags.join(", ")}) passing all public and hidden test cases.`
                      : "Read from standard input and print the required result to standard output."}
                </p>

                <div className="mt-4 flex flex-col gap-4">
                  {currentProblem.sampleTestCases &&
                    currentProblem.sampleTestCases.length > 0 && (
                      <div className="flex flex-col gap-2">
                        <span className="text-[12px] font-medium uppercase leading-[16px] tracking-[0.05em] text-[#3546CA]">
                          SAMPLE TEST CASES
                        </span>
                        <div className="flex flex-col gap-2.5">
                          {currentProblem.sampleTestCases.map((tc, idx) => (
                            <div
                              key={tc.id}
                              className="rounded-[12px] border border-[#E2E8F0] bg-[#F8FAFC] p-3 text-[13px]"
                            >
                              <div className="mb-1.5 font-medium text-[#0F172A]">
                                {tc.title || `Sample ${idx + 1}`}
                              </div>
                              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                                <div>
                                  <div className="text-[11px] font-medium uppercase text-[#64748B]">
                                    Input
                                  </div>
                                  <pre className="mt-1 overflow-x-auto rounded-[8px] border border-[#E2E8F0] bg-white px-2.5 py-1.5 font-mono text-[12px] text-[#0F172A]">
                                    {tc.input || "(empty)"}
                                  </pre>
                                </div>
                                <div>
                                  <div className="text-[11px] font-medium uppercase text-[#64748B]">
                                    Expected Output
                                  </div>
                                  <pre className="mt-1 overflow-x-auto rounded-[8px] border border-[#E2E8F0] bg-white px-2.5 py-1.5 font-mono text-[12px] text-[#0F172A]">
                                    {tc.expectedOutput}
                                  </pre>
                                </div>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                </div>
              </article>

              {/* Right: Dark Coding Editor (Monaco) */}
              <div className="flex flex-col lg:col-span-7">
                <div
                  className={`relative flex flex-col overflow-hidden rounded-[16px] border border-[#0F1F4B] bg-[#0F1429] shadow-md ${
                    isExpanded ? "h-[640px]" : "h-[520px]"
                  }`}
                >
                  <div className="flex items-center justify-between border-b border-[#0F1F4B] bg-[#1B213A] px-4 py-2">
                    <DropdownMenu modal={false}>
                      <DropdownMenuTrigger
                        aria-label="Select programming language"
                        className="inline-flex h-8 items-center gap-2 rounded-[8px] border border-[#64748B]/40 bg-[#0F1429] px-3 text-[13px] font-medium leading-[18px] text-white transition-colors hover:border-[#3546CA] focus:outline-none cursor-pointer"
                      >
                        <LanguageIcon language={selectedLanguage} />
                        <span>{formatLanguageDisplay(selectedLanguage)}</span>
                        <ChevronDown className="ml-1 size-3.5 text-[#94A3B8]" />
                      </DropdownMenuTrigger>
                      <DropdownMenuContent
                        align="start"
                        sideOffset={6}
                        className="min-w-[180px] rounded-[10px] border border-[#2D365A] bg-[#141A33] p-1 text-white shadow-xl"
                      >
                        {availableLanguages.map((lang) => {
                          const isSelected = lang === selectedLanguage;
                          return (
                            <DropdownMenuItem
                              key={lang}
                              onClick={() => handleLanguageChange(lang)}
                              className={`flex cursor-pointer items-center justify-between gap-2 rounded-[7px] px-2.5 py-2 text-[13px] font-medium transition-colors focus:bg-[#232B4D] focus:text-white ${
                                isSelected
                                  ? "bg-[#3546CA]/25 text-white"
                                  : "text-[#CBD5E1] hover:bg-[#232B4D]"
                              }`}
                            >
                              <span className="flex items-center gap-2">
                                <LanguageIcon language={lang} />
                                <span>{formatLanguageDisplay(lang)}</span>
                              </span>
                              {isSelected && (
                                <Check className="size-3.5 text-[#60A5FA]" />
                              )}
                            </DropdownMenuItem>
                          );
                        })}
                      </DropdownMenuContent>
                    </DropdownMenu>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        disabled={isRunning || isSubmitting}
                        onClick={() => void handleRunCode()}
                        className="inline-flex items-center gap-1.5 rounded-[7px] bg-[#475569]/40 px-3 py-1.5 text-[13px] font-medium leading-[18px] text-white transition-colors hover:bg-[#475569]/60 disabled:opacity-60"
                      >
                        {isRunning ? (
                          <Loader2
                            className="size-3.5 animate-spin"
                            aria-hidden="true"
                          />
                        ) : (
                          <img
                            src="/contests/workspace/icon-run.svg"
                            alt=""
                            className="size-3.5 object-contain"
                          />
                        )}
                        {isRunning ? "Running..." : "Run Code"}
                      </button>

                      <button
                        type="button"
                        disabled={isRunning || isSubmitting}
                        onClick={() => void handleSubmitCurrent()}
                        className="inline-flex items-center gap-1.5 rounded-[7px] bg-[#3546CA] px-4 py-1.5 text-[13px] font-medium leading-[18px] text-white transition-colors hover:bg-[#2c3bb0] disabled:opacity-60"
                      >
                        {isSubmitting ? (
                          <Loader2
                            className="size-3.5 animate-spin"
                            aria-hidden="true"
                          />
                        ) : (
                          <img
                            src="/contests/workspace/icon-submit.svg"
                            alt=""
                            className="size-3 object-contain"
                          />
                        )}
                        {isSubmitting ? "Submitting..." : "Submit"}
                      </button>
                    </div>
                  </div>

                  <div className="relative min-h-0 flex-1">
                    <MonacoEditor
                      height="100%"
                      language={toMonacoLanguage(selectedLanguage)}
                      theme="skillos-dark"
                      beforeMount={(monaco) => {
                        monaco.editor.defineTheme("skillos-dark", {
                          base: "vs-dark",
                          inherit: true,
                          rules: [],
                          colors: {
                            "editor.background": "#0F1429",
                            "editorGutter.background": "#0F1429",
                            "editorLineNumber.foreground": "#475569",
                            "editorLineNumber.activeForeground": "#CBD5E1",
                            "editor.lineHighlightBackground": "#1B213A66",
                          },
                        });
                      }}
                      value={currentCode}
                      onChange={(value) => {
                        setCodeByProblem((prev) => ({
                          ...prev,
                          [currentProblem.id]: value ?? "",
                        }));
                      }}
                      options={{
                        minimap: { enabled: false },
                        fontSize: 13.5,
                        lineHeight: 22,
                        fontFamily: "'JetBrains Mono', monospace",
                        fontLigatures: true,
                        tabSize: 4,
                        bracketPairColorization: { enabled: true },
                        smoothScrolling: true,
                        scrollBeyondLastLine: false,
                        padding: { top: 16, bottom: 16 },
                        automaticLayout: true,
                      }}
                    />

                    <button
                      type="button"
                      onClick={() => setIsExpanded((v) => !v)}
                      aria-label={isExpanded ? "Collapse editor" : "Expand editor"}
                      className="absolute bottom-3 right-3 z-10 rounded bg-[#1B213A]/90 p-1.5 text-[#64748B] transition-colors hover:text-white"
                    >
                      <img
                        src="/contests/workspace/icon-expand.svg"
                        alt=""
                        className="size-4 object-contain"
                      />
                    </button>
                  </div>

                  {(runResultByProblem[currentProblem.id] ||
                    runErrorByProblem[currentProblem.id]) && (
                    <div className="max-h-[180px] shrink-0 overflow-y-auto border-t border-[#1E293B] bg-[#0B1020] px-4 py-3 text-white">
                      {runErrorByProblem[currentProblem.id] ? (
                        <div className="flex items-start justify-between gap-2 rounded-[8px] border border-red-500/30 bg-red-500/10 px-3 py-2 text-[12.5px] text-red-300">
                          <span>{runErrorByProblem[currentProblem.id]}</span>
                          <button
                            type="button"
                            onClick={() =>
                              setRunErrorByProblem((prev) => ({
                                ...prev,
                                [currentProblem.id]: null,
                              }))
                            }
                            aria-label="Close output"
                            className="shrink-0 text-red-300/70 hover:text-red-200"
                          >
                            <X className="size-3.5" />
                          </button>
                        </div>
                      ) : (
                        (() => {
                          const runRes = runResultByProblem[currentProblem.id]!;
                          const allPassed =
                            runRes.passedCount === runRes.totalCount &&
                            runRes.totalCount > 0;
                          return (
                            <div className="space-y-2.5">
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <div className="flex items-center gap-2">
                                  <span
                                    className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11.5px] font-semibold ${
                                      allPassed
                                        ? "bg-emerald-500/20 text-emerald-300"
                                        : "bg-red-500/20 text-red-300"
                                    }`}
                                  >
                                    {runRes.verdict}
                                  </span>
                                  <span className="text-[12.5px] text-[#CBD5E1]">
                                    {runRes.passedCount}/{runRes.totalCount}{" "}
                                    sample cases passed
                                  </span>
                                </div>
                                <div className="flex items-center gap-2">
                                  <span className="text-[12px] text-[#94A3B8]">
                                    {runRes.maxRuntimeMs} ms
                                  </span>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setRunResultByProblem((prev) => ({
                                        ...prev,
                                        [currentProblem.id]: null,
                                      }))
                                    }
                                    aria-label="Close output"
                                    className="rounded p-0.5 text-[#94A3B8] hover:bg-[#1E293B] hover:text-white"
                                  >
                                    <X className="size-3.5" />
                                  </button>
                                </div>
                              </div>

                              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                                {runRes.cases.map((tc) => (
                                  <div
                                    key={tc.testCaseId}
                                    className={`rounded-[8px] border p-2.5 text-[12px] ${
                                      tc.passed
                                        ? "border-emerald-500/30 bg-emerald-500/5"
                                        : "border-red-500/30 bg-red-500/5"
                                    }`}
                                  >
                                    <div className="mb-1 flex items-center justify-between gap-2">
                                      <span className="font-medium text-white">
                                        {tc.title}
                                      </span>
                                      <span
                                        className={
                                          tc.passed
                                            ? "text-emerald-300"
                                            : "text-red-300"
                                        }
                                      >
                                        {tc.verdict} ({tc.runtimeMs} ms)
                                      </span>
                                    </div>
                                    {tc.errorOutput ? (
                                      <pre className="mt-1 overflow-x-auto rounded bg-[#0F172A] p-1.5 font-mono text-[11px] text-red-300">
                                        {tc.errorOutput}
                                      </pre>
                                    ) : (
                                      <div className="space-y-1 text-[11px] text-[#94A3B8]">
                                        <div>
                                          Expected:{" "}
                                          <code className="text-[#E2E8F0]">
                                            {tc.expectedOutput}
                                          </code>
                                        </div>
                                        <div>
                                          Actual:{" "}
                                          <code className="text-[#E2E8F0]">
                                            {tc.actualOutput ?? "(empty)"}
                                          </code>
                                        </div>
                                      </div>
                                    )}
                                  </div>
                                ))}
                              </div>
                            </div>
                          );
                        })()
                      )}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Footer - Bottom Action Bar */}
        <footer className="flex flex-wrap items-center justify-between gap-4 border-t border-[#E2E8F0] bg-white px-6 py-4">
          <div className="flex items-center gap-6">
            <button
              type="button"
              onClick={handleClearResponse}
              className="inline-flex items-center gap-1.5 text-[13px] font-medium leading-[18px] text-[#475569] transition-colors hover:text-[#0F172A]"
            >
              <img
                src="/contests/workspace/icon-clear.svg"
                alt=""
                className="size-[16px] object-contain"
              />
              Clear Response
            </button>

            <button
              type="button"
              onClick={handleMarkForReview}
              className="inline-flex items-center gap-1.5 text-[13px] font-medium leading-[18px] text-[#475569] transition-colors hover:text-[#0F172A]"
            >
              <img
                src="/contests/workspace/icon-review.svg"
                alt=""
                className="size-[16px] object-contain"
              />
              Mark for Review
            </button>
          </div>

          <div className="flex items-center gap-4 sm:gap-8">
            <button
              type="button"
              disabled={safeIdx === 0}
              onClick={() => handleSelectProblem(Math.max(0, safeIdx - 1))}
              className="inline-flex h-[46px] w-[140px] items-center justify-center rounded-[10px] border border-[#E2E8F0] bg-white px-4 text-[14px] font-semibold leading-[20px] text-[#0F172A] transition-colors hover:bg-[#F8FAFC] disabled:opacity-50 sm:w-[173px]"
            >
              Previous
            </button>

            <button
              type="button"
              disabled={isFinishing || isRunning || isSubmitting}
              onClick={() => void handleFinishContest()}
              className="inline-flex h-[46px] w-[200px] items-center justify-center gap-2 rounded-[10px] bg-[#3546CA] px-6 text-[14px] font-semibold leading-[20px] text-white shadow-xs transition-colors hover:bg-[#2c3bb0] disabled:opacity-60 sm:w-[300px]"
            >
              {isFinishing && (
                <Loader2 className="size-4 animate-spin" aria-hidden="true" />
              )}
              {isFinishing ? "Finishing..." : "Finish & Submit"}
            </button>
          </div>
        </footer>
      </div>
    </StudentPortalShell>
  );
}
