"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import dynamic from "next/dynamic";
import { ArrowLeft, Check, ChevronDown, Clock, Code2, Loader2, Mic, Monitor, ShieldAlert, ShieldCheck, Video, X } from "lucide-react";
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
import { useSession } from "@/lib/auth/use-session";
import { api } from "@/api/client";
import { useLearnerContestDetailQuery } from "../hooks/use-learner-contests";
import {
  MAX_PROCTORING_VIOLATIONS,
  useAutomatedProctoring,
  type AutomatedProctoringState,
} from "../hooks/use-automated-proctoring";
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

function draftKey(problemId: string, language: string): string {
  return `${problemId}::${language.toLowerCase()}`;
}

function resolveProblemStarterCode(
  problem: LearnerContestProblem,
  language: string,
): string {
  const fromApi = problem.starterCodeByLanguage;
  if (!fromApi) return "";
  const exact = fromApi[language];
  if (exact !== undefined) return exact;
  const lower = language.toLowerCase();
  const matchedKey = Object.keys(fromApi).find((k) => k.toLowerCase() === lower);
  return matchedKey ? fromApi[matchedKey] : "";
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
    case "sql":
      return "sql";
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
    case "sql":
      return "SQL";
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

function statusToneClass(ok: boolean, warn = false): string {
  if (ok) return "bg-[#E6F7EF] text-[#15803D] border-[#16A34A]/20";
  if (warn) return "bg-[#FFF7E6] text-[#B45309] border-[#FBBF24]/30";
  return "bg-[#FEF2F2] text-[#B91C1C] border-[#EF4444]/30";
}

function ProctorStatusPanel({
  proctoring,
  videoRef,
  fullScreenEnforcement,
}: {
  proctoring: AutomatedProctoringState;
  videoRef: React.RefObject<HTMLVideoElement | null>;
  fullScreenEnforcement: boolean;
}) {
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

  const activeColor =
    networkSignal.bars >= 3
      ? "bg-[#16A34A]"
      : networkSignal.bars === 2
        ? "bg-[#FBBF24]"
        : "bg-[#EF4444]";

  const barHeights = ["h-[5px]", "h-[8px]", "h-[11px]", "h-[14px]"] as const;
  const camActive = proctoring.cameraStatus === "active";

  const faceLabel =
    proctoring.faceStatus === "ok"
      ? "1 Face"
      : proctoring.faceStatus === "no_face"
        ? "No Face"
        : proctoring.faceStatus === "multiple_faces"
          ? `${proctoring.faceCount ?? 2}+ Faces`
          : proctoring.faceStatus === "initializing"
            ? "Loading..."
            : "N/A";

  const speechLabel =
    proctoring.vadStatus === "active"
      ? proctoring.speechActive
        ? "Speech"
        : "Quiet"
      : proctoring.vadStatus === "initializing"
        ? "Loading..."
        : "N/A";

  return (
    <div className="flex flex-col gap-2.5">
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

        {proctoring.recordingActive && (
          <div className="absolute right-[5px] top-[5px] inline-flex items-center gap-1 rounded-full bg-[#0F1429]/80 px-2 py-0.5">
            <span className="size-1.5 animate-pulse rounded-full bg-[#EF4444]" />
            <span className="text-[10px] font-medium text-white">
              REC • {proctoring.uploadedChunks}
            </span>
          </div>
        )}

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

      {/* Clear automated proctoring status grid */}
      <div className="grid grid-cols-2 gap-1.5 text-[11px] font-medium">
        <span
          className={`inline-flex items-center gap-1 rounded-[8px] border px-2 py-1 ${statusToneClass(
            proctoring.cameraStatus === "active",
            proctoring.cameraStatus === "idle" || proctoring.cameraStatus === "requesting",
          )}`}
        >
          <Video className="size-3 shrink-0" />
          Cam: {proctoring.cameraStatus === "active" ? "On" : proctoring.cameraStatus}
        </span>

        <span
          className={`inline-flex items-center gap-1 rounded-[8px] border px-2 py-1 ${statusToneClass(
            proctoring.micStatus === "active",
            proctoring.micStatus === "idle" || proctoring.micStatus === "requesting",
          )}`}
        >
          <Mic className="size-3 shrink-0" />
          Mic: {proctoring.micStatus === "active" ? "On" : proctoring.micStatus}
        </span>

        <span
          className={`inline-flex items-center gap-1 rounded-[8px] border px-2 py-1 ${statusToneClass(
            proctoring.screenStatus === "active",
            proctoring.screenStatus === "idle" || proctoring.screenStatus === "requesting",
          )}`}
        >
          <Monitor className="size-3 shrink-0" />
          Screen: {proctoring.screenStatus === "active" ? "On" : proctoring.screenStatus}
        </span>

        <span
          className={`inline-flex items-center gap-1 rounded-[8px] border px-2 py-1 ${statusToneClass(
            proctoring.faceStatus === "ok",
            proctoring.faceStatus === "idle" ||
              proctoring.faceStatus === "initializing" ||
              proctoring.faceStatus === "unavailable",
          )}`}
        >
          <ShieldCheck className="size-3 shrink-0" />
          {faceLabel}
        </span>
      </div>

      <div className="flex items-center justify-between gap-2 rounded-[8px] border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 py-1.5 text-[11px] text-[#475569]">
        <span>VAD: {speechLabel}</span>
        {fullScreenEnforcement && (
          <span
            className={
              proctoring.isFullscreen ? "font-semibold text-[#15803D]" : "font-semibold text-[#B91C1C]"
            }
          >
            {proctoring.isFullscreen ? "Fullscreen" : "FS Exited"}
          </span>
        )}
      </div>

      {proctoring.tabSwitchLimit > 0 && (
        <div
          className={`flex items-center justify-between rounded-[8px] border px-2.5 py-1.5 text-[11px] font-semibold ${statusToneClass(
            proctoring.violationCount === 0,
            proctoring.violationCount < proctoring.tabSwitchLimit,
          )}`}
        >
          <span className="inline-flex items-center gap-1">
            <ShieldAlert className="size-3 shrink-0" />
            Rule Strikes
          </span>
          <span>
            {proctoring.violationCount} / {proctoring.tabSwitchLimit}
          </span>
        </div>
      )}

      <div className="grid grid-cols-2 gap-1.5 text-[11px] font-medium">
        <span
          className={`flex items-center justify-between rounded-[8px] border px-2 py-1 ${statusToneClass(
            proctoring.audioAlertCount === 0,
            proctoring.audioAlertCount <= MAX_PROCTORING_VIOLATIONS,
          )}`}
        >
          <span>Audio</span>
          <span>{proctoring.audioAlertCount}/{MAX_PROCTORING_VIOLATIONS}</span>
        </span>
        <span
          className={`flex items-center justify-between rounded-[8px] border px-2 py-1 ${statusToneClass(
            proctoring.multiFaceAlertCount === 0,
            proctoring.multiFaceAlertCount <= MAX_PROCTORING_VIOLATIONS,
          )}`}
        >
          <span>Faces</span>
          <span>{proctoring.multiFaceAlertCount}/{MAX_PROCTORING_VIOLATIONS}</span>
        </span>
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
  const { user } = useSession();
  const draftStorageKey = user?.userId ? `contest-drafts:${user.userId}:${slug}` : null;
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
    if (contest?.category?.toLowerCase() === "sql") {
      return ["sql"];
    }
    return ["python", "cpp", "java", "javascript"];
  }, [contest]);

  const [currentIdx, setCurrentIdx] = useState(0);
  const [languageByProblem, setLanguageByProblem] = useState<
    Record<string, string>
  >({});
  const [codeByProblemAndLanguage, setCodeByProblemAndLanguage] = useState<
    Record<string, string>
  >({});
  const [lastAutosavedAt, setLastAutosavedAt] = useState<string | null>(null);
  const [remainingMs, setRemainingMs] = useState<number | null>(null);
  const timeoutSubmittedRef = useRef(false);
  const cachedLocalDrafts = useMemo<Record<string, string>>(() => {
    if (!draftStorageKey || typeof window === "undefined") return {};
    try {
      const raw = window.localStorage.getItem(draftStorageKey);
      return raw ? (JSON.parse(raw) as Record<string, string>) : {};
    } catch {
      return {};
    }
  }, [draftStorageKey]);
  const restoredDrafts = useMemo(() => {
    const code: Record<string, string> = {};
    const langs: Record<string, string> = {};
    if (contest?.drafts) {
      for (const [k, v] of Object.entries(contest.drafts)) {
        if (k.startsWith("__lang__::")) {
          langs[k.slice("__lang__::".length)] = v;
        } else {
          code[k] = v;
        }
      }
    }
    return { code, langs };
  }, [contest]);

  const effectiveCodeByProblemAndLanguage = useMemo(
    () => ({ ...restoredDrafts.code, ...cachedLocalDrafts, ...codeByProblemAndLanguage }),
    [restoredDrafts.code, cachedLocalDrafts, codeByProblemAndLanguage],
  );
  const effectiveLanguageByProblem = useMemo(
    () => ({ ...restoredDrafts.langs, ...languageByProblem }),
    [restoredDrafts.langs, languageByProblem],
  );

  const draftsRef = useRef<Record<string, string>>({});
  useEffect(() => {
    const next: Record<string, string> = { ...effectiveCodeByProblemAndLanguage };
    for (const [problemId, lang] of Object.entries(effectiveLanguageByProblem)) {
      if (lang) next[`__lang__::${problemId}`] = lang;
    }
    draftsRef.current = next;
  }, [effectiveCodeByProblemAndLanguage, effectiveLanguageByProblem]);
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

  const proctorVideoRef = useRef<HTMLVideoElement | null>(null);
  const finishContestRef = useRef<(isServerAutoSubmitted?: boolean) => Promise<void>>(async () => {});
  const proctoringEnabled = Boolean(
    contest &&
      contest.status !== "completed" &&
      !contest.hasSubmitted &&
      !contest.isTestCancelled,
  );

  const proctoring = useAutomatedProctoring({
    slug,
    contestId: contest?.id,
    enabled: proctoringEnabled,
    fullScreenEnforcement: Boolean(contest?.fullScreenEnforcement),
    disableClipboard: Boolean(contest?.disableClipboard),
    tabSwitchLimit: contest?.tabSwitchLimit ?? 0,
    videoRef: proctorVideoRef,
    getDraftsSnapshot: () => draftsRef.current,
    onAutoSubmit: () => {
      void finishContestRef.current(true);
    },
  });

  useEffect(() => {
    if (!proctoring.isStarted) {
      return;
    }
    const persistDrafts = async () => {
      const currentDrafts = draftsRef.current;
      if (draftStorageKey) {
        try {
          window.localStorage.setItem(
            draftStorageKey,
            JSON.stringify(currentDrafts),
          );
        } catch {
          // Ignore storage quota errors
        }
      }
      try {
        await api.learnerContests.saveDrafts(slug, {
          drafts: currentDrafts,
          contestId: contest?.id,
        });
        const now = new Date();
        setLastAutosavedAt(
          now.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" }),
        );
      } catch {
        // Keep local draft intact if network sync fails transiently
      }
    };
    const debounceTimer = window.setTimeout(() => {
      void persistDrafts();
    }, 2_000);
    const intervalTimer = window.setInterval(() => {
      void persistDrafts();
    }, 15_000);
    return () => {
      window.clearTimeout(debounceTimer);
      window.clearInterval(intervalTimer);
    };
    }, [effectiveCodeByProblemAndLanguage, effectiveLanguageByProblem, contest?.id, proctoring.isStarted, slug]);

  useEffect(() => {
    if (!contest || contest.phase === "ended" || contest.hasSubmitted || contest.isTestCancelled) {
      return;
    }
    const deadlineIso = contest.personalDeadlineIso || contest.endIso;
    const deadlineMs = deadlineIso
      ? Date.parse(deadlineIso)
      : Date.parse(contest.startIso) + contest.durationMinutes * 60_000;
    if (!Number.isFinite(deadlineMs)) return;

    const tick = () => {
      const left = Math.max(0, deadlineMs - Date.now());
      setRemainingMs(left);
      if (left <= 0 && proctoring.isStarted && !timeoutSubmittedRef.current) {
        timeoutSubmittedRef.current = true;
        toast.info("Time expired! Submitting your latest saved code...");
        void finishContestRef.current(false);
      }
    };

    tick();
    const interval = window.setInterval(tick, 1000);
    return () => window.clearInterval(interval);
  }, [contest, proctoring.isStarted]);

  const safeIdx = Math.min(currentIdx, Math.max(0, problems.length - 1));
  const currentProblem = problems[safeIdx];
  const defaultLanguage = availableLanguages[0] || "python";
  const selectedLanguage =
    effectiveLanguageByProblem[currentProblem.id] ?? defaultLanguage;
  const currentCode =
    effectiveCodeByProblemAndLanguage[draftKey(currentProblem.id, selectedLanguage)] ??
    resolveProblemStarterCode(currentProblem, selectedLanguage);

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
    setLanguageByProblem((prev) => ({
      ...prev,
      [currentProblem.id]: nextLang,
    }));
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
    setCodeByProblemAndLanguage((prev) => ({
      ...prev,
      [draftKey(currentProblem.id, selectedLanguage)]: resolveProblemStarterCode(
        currentProblem,
        selectedLanguage,
      ),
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

  const handleFinishContest = async (isServerAutoSubmitted = false) => {
    setIsFinishing(true);
    const unsentProblems = problems.filter((p) => {
      if (statusByProblem[p.id] === "answered") return false;
      const lang = effectiveLanguageByProblem[p.id] ?? defaultLanguage;
      const starterCode = resolveProblemStarterCode(p, lang).trim();
      const draft = effectiveCodeByProblemAndLanguage[draftKey(p.id, lang)]?.trim();
      return Boolean(draft && draft !== starterCode);
    });

    if (!isServerAutoSubmitted) {
      try {
        await api.learnerContests.finishAttempt(slug, {
          drafts: draftsRef.current,
          contestId: contest?.id,
        });
      } catch (error) {
        const msg =
          error instanceof Error && error.message
            ? error.message
            : "Failed to finish contest attempt.";
        toast.error(msg);
        setIsFinishing(false);
        return;
      }
    }

    const extraSubmitted = unsentProblems.length;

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
      if (draftStorageKey) {
        window.localStorage.removeItem(draftStorageKey);
      }
    } catch {
      // Ignore storage errors
    }
    proctoring.stopProctoring();
    toast.success("Assessment responses saved!");
    router.push(`/contests/${encodeURIComponent(slug)}/submitted`);
  };

  useEffect(() => {
    finishContestRef.current = handleFinishContest;
  });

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

  if (proctoring.testCancelled || contest.isTestCancelled) {
    return (
      <StudentPortalShell brandHref={STUDENT_CONTESTS_PATH}>
        <div className="flex min-h-[calc(100vh-84px)] items-center justify-center bg-[#F8FAFC] p-6">
          <div className="max-w-md rounded-[16px] border border-[#EF4444]/30 bg-white p-8 text-center shadow-xs">
            <div className="mx-auto mb-3 flex size-12 items-center justify-center rounded-full bg-[#FEF2F2] text-[#DC2626]">
              <ShieldAlert className="size-6" />
            </div>
            <h1 className="text-[20px] font-semibold text-[#0F172A]">
              Test Cancelled
            </h1>
            <p className="mt-2 text-[14px] text-[#475569]">
              {proctoring.cancellationReason ||
                contest.cancellationReason ||
                "Your contest session was cancelled due to proctoring violations."}
            </p>
            <p className="mt-1.5 text-[13px] font-medium text-[#64748B]">
              Ask admin to approve.
            </p>
            <Link
              href={STUDENT_CONTESTS_PATH}
              className="mt-6 inline-flex h-10 items-center gap-2 rounded-[10px] bg-[#DC2626] px-5 text-[13px] font-semibold text-white transition-colors hover:bg-[#B91C1C]"
            >
              <ArrowLeft className="size-4" />
              Back to Contests
            </Link>
          </div>
        </div>
      </StudentPortalShell>
    );
  }

  if (contest.studentAction === "upcoming" || contest.studentAction === "enroll") {
    return (
      <StudentPortalShell brandHref={STUDENT_CONTESTS_PATH}>
        <div className="flex min-h-[calc(100vh-84px)] items-center justify-center bg-[#F8FAFC] p-6">
          <div className="max-w-md rounded-[16px] border border-[#E2E8F0] bg-white p-8 text-center shadow-xs">
            <h1 className="text-[20px] font-semibold text-[#0F172A]">
              {contest.studentAction === "upcoming" ? "Contest Is Upcoming" : "Enrollment Required"}
            </h1>
            <p className="mt-2 text-[14px] text-[#475569]">
              {contest.studentAction === "upcoming"
                ? "The workspace will be available when the contest starts."
                : "Enroll in this contest before entering the workspace."}
            </p>
            <Link
              href={`/contests/${encodeURIComponent(contest.slug)}`}
              className="mt-5 inline-flex h-10 items-center gap-2 rounded-[10px] bg-[#3546CA] px-5 text-[13px] font-semibold text-white"
            >
              <ArrowLeft className="size-4" />
              Back to Contest
            </Link>
          </div>
        </div>
      </StudentPortalShell>
    );
  }

  if (contest.phase === "ended" || contest.hasSubmitted) {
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

            <ProctorStatusPanel
              proctoring={proctoring}
              videoRef={proctorVideoRef}
              fullScreenEnforcement={Boolean(contest.fullScreenEnforcement)}
            />
          </aside>

          {/* Main Problem + Editor Area */}
          <div className="flex flex-col gap-4 p-4 lg:col-span-10 lg:p-6">
            {/* Automated Proctoring Recovery Banner (no human proctor) */}
            {proctoring.isStarted &&
              ((contest.fullScreenEnforcement && !proctoring.isFullscreen) ||
                proctoring.screenStatus === "stopped" ||
                proctoring.screenStatus === "denied") && (
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-[12px] border border-[#EF4444]/30 bg-[#FEF2F2] px-4 py-2.5 text-[13px] text-[#991B1B]">
                  <div className="flex items-center gap-2 font-medium">
                    <ShieldAlert className="size-4 shrink-0 text-[#DC2626]" />
                    <span>
                      {contest.fullScreenEnforcement && !proctoring.isFullscreen
                        ? "Fullscreen mode was exited. Re-enter fullscreen to comply with automated proctoring rules."
                        : "Screen sharing is not active. Restart screen sharing to comply with automated proctoring rules."}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    {contest.fullScreenEnforcement && !proctoring.isFullscreen && (
                      <button
                        type="button"
                        onClick={() => void proctoring.reenterFullscreen()}
                        className="rounded-[8px] bg-[#DC2626] px-3 py-1.5 text-[12px] font-semibold text-white transition-colors hover:bg-[#B91C1C]"
                      >
                        Re-enter Fullscreen
                      </button>
                    )}
                    {(proctoring.screenStatus === "stopped" ||
                      proctoring.screenStatus === "denied") && (
                      <button
                        type="button"
                        onClick={() => void proctoring.restartScreenShare()}
                        className="rounded-[8px] border border-[#DC2626]/40 bg-white px-3 py-1.5 text-[12px] font-semibold text-[#991B1B] transition-colors hover:bg-[#FEE2E2]"
                      >
                        Restart Screen Share
                      </button>
                    )}
                  </div>
                </div>
              )}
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

              <div className="flex flex-wrap items-center gap-2">
                {remainingMs !== null && (
                  <span
                    className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 font-mono text-[12px] font-semibold leading-[16px] ${
                      remainingMs <= 5 * 60_000
                        ? "border-[#FECACA] bg-[#FEF2F2] text-[#DC2626]"
                        : "border-[#CBD5E1] bg-[#F8FAFC] text-[#0F172A]"
                    }`}
                  >
                    <Clock className="size-3.5" aria-hidden="true" />
                    {(() => {
                      const totalSec = Math.floor(remainingMs / 1000);
                      const hrs = Math.floor(totalSec / 3600);
                      const mins = Math.floor((totalSec % 3600) / 60);
                      const secs = totalSec % 60;
                      const pad = (n: number) => String(n).padStart(2, "0");
                      return hrs > 0 ? `${pad(hrs)}:${pad(mins)}:${pad(secs)}` : `${pad(mins)}:${pad(secs)}`;
                    })()}
                  </span>
                )}

                {lastAutosavedAt && (
                  <span className="hidden sm:inline-flex items-center rounded-full border border-[#E2E8F0] bg-white px-2.5 py-1 text-[11px] font-medium text-[#64748B]">
                    Saved {lastAutosavedAt}
                  </span>
                )}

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
                {currentProblem.description?.trim() ? (
                  <div
                    className="mt-2 border-b border-[#E2E8F0] pb-4 text-[14px] font-normal leading-[22px] text-[#475569] [&_p]:mb-2 [&_p:last-child]:mb-0 [&_blockquote]:border-l-2 [&_blockquote]:border-[#CBD5E1] [&_blockquote]:pl-3 [&_blockquote]:text-[#475569] [&_strong]:font-semibold [&_strong]:text-[#0F172A] [&_ul]:list-disc [&_ul]:pl-5 [&_ol]:list-decimal [&_ol]:pl-5 [&_code]:rounded [&_code]:bg-[#F1F5F9] [&_code]:px-1.5 [&_code]:py-0.5 [&_code]:font-mono [&_code]:text-[12.5px] [&_pre]:overflow-x-auto [&_pre]:rounded-lg [&_pre]:bg-[#F1F5F9] [&_pre]:p-3"
                    dangerouslySetInnerHTML={{ __html: currentProblem.description }}
                  />
                ) : (
                  <p className="mt-1.5 whitespace-pre-wrap border-b border-[#E2E8F0] pb-4 text-[14px] font-normal leading-[22px] text-[#475569]">
                    {currentProblem.tags.length > 0
                      ? `Solve "${currentProblem.title}" (${currentProblem.tags.join(", ")}) passing all public and hidden test cases.`
                      : "Read from standard input and print the required result to standard output."}
                  </p>
                )}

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
                        setCodeByProblemAndLanguage((prev) => ({
                          ...prev,
                          [draftKey(currentProblem.id, selectedLanguage)]:
                            value ?? "",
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

        {/* Automated Proctoring Setup Gate (user gesture required for screen share & fullscreen) */}
        {!proctoring.isStarted && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F172A]/70 p-4 backdrop-blur-xs">
            <div className="w-full max-w-lg rounded-[16px] border border-[#E2E8F0] bg-white p-6 shadow-xl">
              <div className="flex items-center gap-3">
                <div className="flex size-10 items-center justify-center rounded-[12px] bg-[#EEF2FF] text-[#3546CA]">
                  <ShieldCheck className="size-5" />
                </div>
                <div>
                  <h2 className="text-[18px] font-semibold text-[#0F172A]">
                    Automated Proctoring Setup
                  </h2>
                  <p className="text-[13px] text-[#475569]">
                    No human proctor — rules are enforced automatically during this contest.
                  </p>
                </div>
              </div>

              <ul className="mt-4 space-y-2 rounded-[12px] border border-[#E2E8F0] bg-[#F8FAFC] p-4 text-[13px] text-[#334155]">
                <li className="flex items-center gap-2">
                  <Video className="size-4 shrink-0 text-[#3546CA]" />
                  <span>Camera &amp; microphone access with periodic chunked recording</span>
                </li>
                <li className="flex items-center gap-2">
                  <Monitor className="size-4 shrink-0 text-[#3546CA]" />
                  <span>Screen sharing &amp; browser tab/focus monitoring</span>
                </li>
                <li className="flex items-center gap-2">
                  <ShieldCheck className="size-4 shrink-0 text-[#3546CA]" />
                  <span>Automated face, phone &amp; speech detection</span>
                </li>
                <li className="flex items-center gap-2">
                  <ShieldAlert className="size-4 shrink-0 text-[#DC2626]" />
                  <span>
                    Copy/paste blocked in browser &amp; screenshot shortcuts flagged
                  </span>
                </li>
                <li className="flex items-center gap-2">
                  <ShieldAlert className="size-4 shrink-0 text-[#DC2626]" />
                  <span>
                    First 2 alerts warn you; a 3rd repeat of a monitored violation cancels the test
                  </span>
                </li>
                {contest.fullScreenEnforcement && (
                  <li className="flex items-center gap-2">
                    <ShieldAlert className="size-4 shrink-0 text-[#B45309]" />
                    <span>Fullscreen mode required throughout the contest</span>
                  </li>
                )}
              </ul>

              <div className="mt-5 flex items-center justify-end gap-3">
                <Link
                  href={STUDENT_CONTESTS_PATH}
                  className="inline-flex h-10 items-center rounded-[10px] border border-[#E2E8F0] px-4 text-[13px] font-semibold text-[#475569] hover:bg-[#F8FAFC]"
                >
                  Exit
                </Link>
                <button
                  type="button"
                  disabled={proctoring.isStarting}
                  onClick={() => void proctoring.startProctoring()}
                  className="inline-flex h-10 items-center gap-2 rounded-[10px] bg-[#3546CA] px-5 text-[13px] font-semibold text-white transition-colors hover:bg-[#2c3bb0] disabled:opacity-60"
                >
                  {proctoring.isStarting && (
                    <Loader2 className="size-4 animate-spin" />
                  )}
                  {proctoring.isStarting
                    ? "Starting Proctoring..."
                    : "Enable Proctoring & Start"}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </StudentPortalShell>
  );
}
