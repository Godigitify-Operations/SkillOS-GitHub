"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Loader2 } from "lucide-react";
import { ContestNavButton } from "./contest-nav-button";
import { FluidArrowRight } from "@/components/ui/fluid-arrow";
import { StudentPortalShell } from "@/components/layout/student-portal-shell";
import { STUDENT_CONTESTS_PATH } from "@/lib/routes";
import {
  useJoinContestMutation,
  useLearnerContestDetailQuery,
} from "../hooks/use-learner-contests";

function CornerWavesBackground() {
  return (
    <>
      <svg
        aria-hidden="true"
        viewBox="0 0 384 384"
        fill="none"
        className="pointer-events-none fixed left-0 top-0 z-0 size-[384px] opacity-40"
      >
        <path
          d="M0 0H320C275 88 210 156 125 205C65 240 26 298 0 364V0Z"
          fill="#E8EDFF"
          fillOpacity="0.55"
        />
        <path
          d="M0 0H225C185 72 130 128 62 168C28 188 10 226 0 268V0Z"
          fill="#D2DAFE"
          fillOpacity="0.45"
        />
      </svg>
      <svg
        aria-hidden="true"
        viewBox="0 0 384 384"
        fill="none"
        className="pointer-events-none fixed bottom-0 right-0 z-0 size-[384px] opacity-40"
      >
        <path
          d="M384 384H64C109 296 174 228 259 179C319 144 358 86 384 20V384Z"
          fill="#E8EDFF"
          fillOpacity="0.55"
        />
        <path
          d="M384 384H159C199 312 254 256 322 216C356 196 374 158 384 116V384Z"
          fill="#D2DAFE"
          fillOpacity="0.45"
        />
      </svg>
    </>
  );
}

function formatScheduledStarts(iso?: string | null): string {
  if (!iso) return "TBA";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "TBA";
  const datePart = date.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
  const timePart = date.toLocaleTimeString("en-IN", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
    timeZoneName: "short",
  });
  return `${datePart}, ${timePart}`;
}

function computeRemaining(targetIso?: string | null) {
  if (!targetIso) {
    return { totalSeconds: 0, hours: "00", minutes: "00", seconds: "00" };
  }
  const targetMs = new Date(targetIso).getTime();
  if (Number.isNaN(targetMs)) {
    return { totalSeconds: 0, hours: "00", minutes: "00", seconds: "00" };
  }
  const diffSec = Math.max(0, Math.floor((targetMs - Date.now()) / 1000));
  const h = Math.floor(diffSec / 3600);
  const m = Math.floor((diffSec % 3600) / 60);
  const s = diffSec % 60;
  return {
    totalSeconds: diffSec,
    hours: String(h).padStart(2, "0"),
    minutes: String(m).padStart(2, "0"),
    seconds: String(s).padStart(2, "0"),
  };
}

const CHECKLIST_ITEMS = [
  { label: "System compatibility check", badge: "Completed", done: true },
  { label: "Camera access", badge: "Allowed", done: true },
  { label: "Microphone access", badge: "Allowed", done: true },
  { label: "Browser requirements", badge: "Supported", done: true },
  { label: "Proctoring session", badge: "Will start automatically", done: false },
] as const;

const INSTRUCTIONS = [
  {
    iconSrc: "/contests/waiting-room/icon-inst-camera.svg",
    text: "Keep your camera on throughout the test.",
  },
  {
    iconSrc: "/contests/waiting-room/icon-inst-quiet.svg",
    text: "Ensure a quiet environment.",
  },
  {
    iconSrc: "/contests/waiting-room/icon-inst-tabs.svg",
    text: "Do not switch tabs or open other applications.",
  },
  {
    iconSrc: "/contests/waiting-room/icon-inst-guidelines.svg",
    text: "Follow all proctoring guidelines.",
  },
] as const;

export function ContestWaitingRoomPage({ slug }: { slug: string }) {
  const router = useRouter();
  const detailQuery = useLearnerContestDetailQuery(slug);
  const joinMutation = useJoinContestMutation();
  const contest = detailQuery.data;

  const [isNavigating, setIsNavigating] = useState(false);
  const [countdown, setCountdown] = useState(() =>
    computeRemaining(contest?.startIso),
  );

  useEffect(() => {
    if (!contest?.startIso) return;
    const id = window.setInterval(() => {
      setCountdown(computeRemaining(contest.startIso));
    }, 1000);
    return () => window.clearInterval(id);
  }, [contest?.startIso]);

  const effectiveCountdown =
    contest?.status === "ongoing"
      ? { totalSeconds: 0, hours: "00", minutes: "00", seconds: "00" }
      : countdown;

  const hasStarted =
    contest?.status === "ongoing" ||
    (Boolean(contest?.startIso) && effectiveCountdown.totalSeconds === 0);

  const handleContinue = () => {
    if (!contest) return;
    setIsNavigating(true);
    const workspaceUrl = `/contests/${encodeURIComponent(contest.slug)}/workspace`;
    if (contest.status === "ongoing" && !contest.isJoined) {
      joinMutation.mutate(
        { slug: contest.slug, contestId: contest.id, title: contest.title },
        {
          onSuccess: () => {
            router.push(workspaceUrl);
          },
          onError: () => {
            setIsNavigating(false);
          },
        },
      );
      return;
    }
    router.push(workspaceUrl);
  };

  return (
    <StudentPortalShell brandHref={STUDENT_CONTESTS_PATH}>
      <div className="relative flex min-h-[calc(100vh-84px)] flex-col justify-center bg-[#F8FAFC] text-[#0F172A]">
        <CornerWavesBackground />

        <div className="relative z-10 mx-auto w-full max-w-[1440px] px-4 py-4 sm:px-6 lg:px-12 xl:px-[104px]">
          {detailQuery.isLoading ? (
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
              <div className="h-[580px] animate-pulse rounded-[16px] border border-[#E2E8F0] bg-white lg:col-span-7" />
              <div className="space-y-4 lg:col-span-5">
                <div className="h-[280px] animate-pulse rounded-[16px] border border-[#E2E8F0] bg-white" />
                <div className="h-[260px] animate-pulse rounded-[16px] border border-[#E2E8F0] bg-white" />
              </div>
            </div>
          ) : detailQuery.isError || !contest ? (
            <div className="mx-auto max-w-lg py-12">
              <div className="rounded-[16px] border border-[#E2E8F0] bg-white p-8 text-center shadow-[0px_4px_24px_-4px_rgba(15,23,42,0.06)]">
                <h1 className="text-[20px] font-semibold text-[#0F172A]">
                  Contest not found
                </h1>
                <p className="mt-2 text-[14px] text-[#475569]">
                  We could not load the waiting room for this contest.
                </p>
                <Link
                  href={STUDENT_CONTESTS_PATH}
                  className="mt-6 inline-flex h-10 items-center gap-2 rounded-[10px] bg-[#3546CA] px-5 text-[13px] font-semibold text-white transition-colors hover:bg-[#2c3bb0]"
                >
                  <ArrowLeft className="size-4" />
                  Back to Contests
                </Link>
              </div>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-1 items-stretch gap-5 lg:grid-cols-12">
                {/* Left Column: Hero + Countdown Card */}
                <div className="flex flex-col justify-between gap-3 lg:col-span-7">
                  {/* Header */}
                  <div className="flex flex-col items-center text-center">
                    <img
                      src="/contests/waiting-room/time-management-pana.svg"
                      alt="Waiting room illustration"
                      className="mb-2 h-[108px] w-auto object-contain lg:h-[116px]"
                    />

                    <h1 className="text-[28px] font-bold leading-[36px] tracking-[-0.0208em] text-[#0F172A] lg:text-[32px] lg:leading-[40px]">
                      {hasStarted ? (
                        <>
                          Your test is{" "}
                          <span className="text-[#3546CA]">ready to begin</span>
                        </>
                      ) : (
                        <>
                          Your test{" "}
                          <span className="text-[#3546CA]">hasn&apos;t started yet</span>
                        </>
                      )}
                    </h1>

                    <p className="mt-1 max-w-[560px] text-[13px] font-normal leading-[19px] text-[#475569]">
                      Please remain on this screen. The assessment for{" "}
                      <span className="font-semibold text-[#0F172A]">
                        {contest.title}
                      </span>{" "}
                      will automatically launch as soon as the test coordinator starts the session.
                    </p>
                  </div>

                  {/* Article - Countdown & Details Card */}
                  <article className="overflow-hidden rounded-[16px] border border-[#E2E8F0] bg-white shadow-[0px_4px_24px_-4px_rgba(15,23,42,0.06)]">
                    {/* Countdown Band */}
                    <div className="flex flex-col items-center gap-2.5 border-b border-[#E2E8F0] bg-[#E8EDFF] px-6 py-4">
                      <span className="text-[11px] font-semibold uppercase leading-[16px] tracking-[0.1em] text-[#0F1F4B]">
                        TEST STARTS IN
                      </span>

                      <div className="flex items-center justify-center gap-2.5">
                        <div className="flex flex-col items-center gap-1">
                          <div className="flex size-[64px] items-center justify-center rounded-[14px] border border-[#E2E8F0] bg-white shadow-xs lg:size-[68px]">
                            <span className="text-[28px] font-bold leading-[36px] tracking-[-0.0156em] text-[#0F1F4B]">
                              {effectiveCountdown.hours}
                            </span>
                          </div>
                          <span className="text-[11px] font-medium leading-[14px] text-[#475569]">
                            Hours
                          </span>
                        </div>

                        <span className="pb-5 text-[22px] font-semibold leading-[28px] text-[#A7B7FF]">
                          :
                        </span>

                        <div className="flex flex-col items-center gap-1">
                          <div className="flex size-[64px] items-center justify-center rounded-[14px] border border-[#E2E8F0] bg-white shadow-xs lg:size-[68px]">
                            <span className="text-[28px] font-bold leading-[36px] tracking-[-0.0156em] text-[#0F1F4B]">
                              {effectiveCountdown.minutes}
                            </span>
                          </div>
                          <span className="text-[11px] font-medium leading-[14px] text-[#475569]">
                            Minutes
                          </span>
                        </div>

                        <span className="pb-5 text-[22px] font-semibold leading-[28px] text-[#A7B7FF]">
                          :
                        </span>

                        <div className="flex flex-col items-center gap-1">
                          <div className="flex size-[64px] items-center justify-center rounded-[14px] border border-[#E2E8F0] bg-white shadow-xs lg:size-[68px]">
                            <span className="text-[28px] font-bold leading-[36px] tracking-[-0.0156em] text-[#0F1F4B]">
                              {effectiveCountdown.seconds}
                            </span>
                          </div>
                          <span className="text-[11px] font-medium leading-[14px] text-[#475569]">
                            Seconds
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Metadata Rows */}
                    <div className="divide-y divide-[#E2E8F0] px-5 py-1">
                      <div className="flex items-center justify-between gap-3 py-2.5">
                        <div className="flex items-center gap-2.5">
                          <img
                            src="/contests/waiting-room/icon-schedule.svg"
                            alt=""
                            className="size-[16px] object-contain"
                          />
                          <span className="text-[13px] font-normal leading-[19px] text-[#475569]">
                            Scheduled starts
                          </span>
                        </div>
                        <span className="text-right text-[13px] font-semibold leading-[19px] text-[#0F172A]">
                          {formatScheduledStarts(contest.startIso)}
                        </span>
                      </div>

                      <div className="flex items-center justify-between gap-3 py-2.5">
                        <div className="flex items-center gap-2.5">
                          <img
                            src="/contests/waiting-room/icon-test-name.svg"
                            alt=""
                            className="size-[16px] object-contain"
                          />
                          <span className="text-[13px] font-normal leading-[19px] text-[#475569]">
                            Test name
                          </span>
                        </div>
                        <span className="text-right text-[13px] font-semibold leading-[19px] text-[#0F172A]">
                          {contest.title}
                        </span>
                      </div>

                      <div className="flex items-center justify-between gap-3 py-2.5">
                        <div className="flex items-center gap-2.5">
                          <img
                            src="/contests/waiting-room/icon-duration.svg"
                            alt=""
                            className="size-[16px] object-contain"
                          />
                          <span className="text-[13px] font-normal leading-[19px] text-[#475569]">
                            Duration
                          </span>
                        </div>
                        <span className="text-right text-[13px] font-semibold leading-[19px] text-[#0F172A]">
                          {contest.durationMinutes} minutes (begins on start)
                        </span>
                      </div>

                      <div className="flex items-center justify-between gap-3 py-2.5">
                        <div className="flex items-center gap-2.5">
                          <img
                            src="/contests/waiting-room/icon-proctoring.svg"
                            alt=""
                            className="size-[16px] object-contain"
                          />
                          <span className="text-[13px] font-normal leading-[19px] text-[#475569]">
                            Proctoring
                          </span>
                        </div>
                        <div className="flex items-center gap-2">
                          <span
                            className="size-2.5 rounded-full bg-[#16A34A]"
                            aria-hidden="true"
                          />
                          <span className="text-[13px] font-semibold leading-[19px] text-[#0F1F4B]">
                            Camera &amp; Mic Ready
                          </span>
                          <img
                            src="/contests/waiting-room/icon-camera-small.svg"
                            alt=""
                            className="size-4 object-contain"
                          />
                        </div>
                      </div>
                    </div>
                  </article>
                </div>

                {/* Right Column: Checklist + Important Instructions */}
                <div className="flex flex-col justify-between gap-4 lg:col-span-5">
                  {/* Article - Before the test starts */}
                  <article className="rounded-[16px] border border-[#E2E8F0] bg-white p-5 shadow-[0px_4px_24px_-4px_rgba(15,23,42,0.06)]">
                    <h2 className="mb-2 text-[17px] font-semibold leading-[24px] text-[#0F172A]">
                      Before the test starts
                    </h2>

                    <div className="divide-y divide-[#E2E8F0]">
                      {CHECKLIST_ITEMS.map((item) => (
                        <div
                          key={item.label}
                          className="flex items-center justify-between gap-3 py-2.5 last:pb-0.5"
                        >
                          <div className="flex items-center gap-2.5">
                            {item.done ? (
                              <span className="flex size-5 shrink-0 items-center justify-center rounded-full bg-[#16A34A]">
                                <img
                                  src="/contests/system-check/icon-status-pass.svg"
                                  alt=""
                                  className="size-3 object-contain"
                                />
                              </span>
                            ) : (
                              <span
                                className="size-5 shrink-0 rounded-full border-2 border-[#CBD5E1]"
                                aria-hidden="true"
                              />
                            )}
                            <span className="text-[13.5px] font-normal leading-[20px] text-[#0F172A]">
                              {item.label}
                            </span>
                          </div>

                          <span
                            className={
                              item.done
                                ? "shrink-0 rounded-[10px] bg-[#E6F7EF] px-2.5 py-0.5 text-[11.5px] font-medium leading-[16px] text-[#0F1F4B]"
                                : "shrink-0 rounded-full bg-[#F3E8FF] px-2.5 py-0.5 text-[11.5px] font-medium leading-[16px] text-[#5227FF]"
                            }
                          >
                            {item.badge}
                          </span>
                        </div>
                      ))}
                    </div>
                  </article>

                  {/* Article - Important Instructions */}
                  <article className="rounded-[16px] border border-[#E2E8F0] bg-white p-5 shadow-[0px_4px_24px_-4px_rgba(15,23,42,0.06)]">
                    <div className="mb-2 flex items-center gap-3">
                      <div className="flex size-8 shrink-0 items-center justify-center rounded-[10px] bg-[#3546CA]">
                        <img
                          src="/contests/waiting-room/icon-instructions-header.svg"
                          alt=""
                          className="size-[16px] object-contain"
                        />
                      </div>
                      <h2 className="text-[17px] font-semibold leading-[24px] text-[#0F172A]">
                        Important Instructions
                      </h2>
                    </div>

                    <div className="divide-y divide-[#E2E8F0]">
                      {INSTRUCTIONS.map((item) => (
                        <div
                          key={item.text}
                          className="flex items-center gap-3 py-2.5 last:pb-0.5"
                        >
                          <img
                            src={item.iconSrc}
                            alt=""
                            className="size-[16px] shrink-0 object-contain"
                          />
                          <span className="text-[13.5px] font-normal leading-[20px] text-[#0F172A]">
                            {item.text}
                          </span>
                        </div>
                      ))}
                    </div>
                  </article>
                </div>
              </div>

              {/* Bottom Action Bar */}
              <div className="mx-auto mt-4 flex w-full max-w-[500px] items-center gap-6">
                <ContestNavButton
                  href={`/contests/${encodeURIComponent(slug)}/system-check`}
                  className="inline-flex h-[42px] w-[148px] shrink-0 items-center justify-center rounded-[10px] border border-[#3546CA] bg-white px-6 text-[14px] font-semibold leading-[20px] text-[#3546CA] transition-colors hover:bg-[#E8EDFF]"
                >
                  Back
                </ContestNavButton>

                <button
                  type="button"
                  disabled={
                    joinMutation.isPending ||
                    isNavigating ||
                    contest.status === "completed" ||
                    contest.hasSubmitted ||
                    contest.isTestCancelled
                  }
                  onClick={handleContinue}
                  className="group inline-flex h-[42px] flex-1 items-center justify-center gap-2 rounded-[10px] bg-[#3546CA] px-8 text-[14px] font-semibold leading-[20px] text-white transition-colors hover:bg-[#2c3bb0] disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {(joinMutation.isPending || isNavigating) && (
                    <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                  )}
                  <span>
                    {contest.isTestCancelled
                      ? "Ask admin to approve"
                      : contest.hasSubmitted
                        ? "Already Submitted"
                        : contest.status === "completed"
                          ? "Contest Ended"
                          : joinMutation.isPending
                            ? "Starting..."
                            : isNavigating
                              ? "Entering..."
                              : "Continue"}
                  </span>
                  {!(
                    joinMutation.isPending ||
                    isNavigating ||
                    contest.status === "completed" ||
                    contest.hasSubmitted ||
                    contest.isTestCancelled
                  ) && <FluidArrowRight className="size-4" />}
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </StudentPortalShell>
  );
}
