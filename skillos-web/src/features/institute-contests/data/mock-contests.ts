import type { StatusTone } from "@/components/shared/status-pill";
import type { ContestStatus, RuntimeLanguageOption } from "../types/contest";

export const CONTEST_STATUS_META: Record<
  ContestStatus,
  { label: string; tone: StatusTone; shortSubtext: string }
> = {
  live: { label: "Live Now", tone: "positive", shortSubtext: "Proctoring active" },
  upcoming: { label: "Upcoming", tone: "info", shortSubtext: "Scheduled" },
  draft: { label: "Draft", tone: "warning", shortSubtext: "Pending publish" },
  ended: { label: "Ended", tone: "neutral", shortSubtext: "Results finalized" },
};

export const RUNTIME_LANGUAGES: { id: RuntimeLanguageOption; label: string }[] = [
  { id: "python", label: "Python 3.12" },
  { id: "cpp", label: "C++20 (GCC 13)" },
  { id: "java", label: "Java 21 LTS" },
  { id: "typescript", label: "Node 20 / TS" },
  { id: "rust", label: "Rust 1.76" },
  { id: "go", label: "Go 1.22" },
];
