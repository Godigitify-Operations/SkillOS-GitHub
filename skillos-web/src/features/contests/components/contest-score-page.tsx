"use client";

import { useMemo } from "react";
import Link from "next/link";
import { StudentPortalShell } from "@/components/layout/student-portal-shell";
import { ContestNavButton } from "./contest-nav-button";
import { useSession } from "@/lib/auth/use-session";
import { useMyProfile } from "@/features/account/data/queries";
import { STUDENT_CONTESTS_PATH } from "@/lib/routes";
import {
  useLearnerContestAnalyticsQuery,
  useLearnerContestDetailQuery,
} from "../hooks/use-learner-contests";

interface StoredAttemptSummary {
  answered: number;
  unanswered: number;
  review: number;
}

function readStoredSummary(slug: string): StoredAttemptSummary | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.sessionStorage.getItem(`contest-attempt-summary:${slug}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<StoredAttemptSummary>;
    if (
      typeof parsed.answered === "number" &&
      typeof parsed.unanswered === "number" &&
      typeof parsed.review === "number"
    ) {
      return {
        answered: parsed.answered,
        unanswered: parsed.unanswered,
        review: parsed.review,
      };
    }
    return null;
  } catch {
    return null;
  }
}

export function ContestScorePage({ slug }: { slug: string }) {
  const { user } = useSession();
  const { data: profile } = useMyProfile();
  const detailQuery = useLearnerContestDetailQuery(slug);
  const analyticsQuery = useLearnerContestAnalyticsQuery();

  const contest = detailQuery.data;
  const report = useMemo(() => {
    const reports = analyticsQuery.data?.recentReports ?? [];
    return reports.find((r) => r.slug === slug) ?? null;
  }, [analyticsQuery.data, slug]);

  const storedSummary = useMemo(() => readStoredSummary(slug), [slug]);

  const totalPoints = contest?.totalPoints || 370;
  const totalProblems = contest?.problemsCount || report?.problemsCount || 1;

  const answeredCount =
    report?.solvedCount ?? storedSummary?.answered ?? 0;
  const reviewCount = storedSummary?.review ?? 0;
  const unansweredCount =
    storedSummary?.unanswered ?? Math.max(0, totalProblems - answeredCount);

  const accuracyPercent =
    report?.accuracyPercent ??
    (totalProblems > 0 ? Math.round((answeredCount / totalProblems) * 100) : 0);

  const earnedPoints = report
    ? Math.round((report.scorePercent / 100) * totalPoints)
    : totalProblems > 0
      ? Math.round((answeredCount / totalProblems) * totalPoints)
      : 0;

  const candidateName = user?.userName || profile?.userName || "Candidate";
  const candidateEmail = profile?.email || user?.userName || "candidate@techlearns.in";
  const candidateRoll = (user?.userId || contest?.id || "2026CAND")
    .replace(/-/g, "")
    .slice(0, 10)
    .toUpperCase();
  const submissionRef = `SKL-${(contest?.code || "CONTEST").toUpperCase()}-${slug
    .replace(/[^a-z0-9]/gi, "")
    .slice(-6)
    .toUpperCase()}`;

  return (
    <StudentPortalShell brandHref={STUDENT_CONTESTS_PATH}>
      <div className="flex min-h-[calc(100vh-84px)] flex-col items-center justify-center bg-[#F8FAFC] px-4 py-4 text-[#0F172A]">
        <div className="flex w-full max-w-[768px] flex-col items-center rounded-[20px] border border-[#E2E8F0] bg-white p-6 shadow-[0px_12px_40px_-8px_rgba(15,23,42,0.08)] lg:p-7">
          <h1 className="text-center text-[30px] font-bold leading-[38px] tracking-[-0.0208em] text-[#0F172A] lg:text-[34px] lg:leading-[42px]">
            Assessment <span className="text-[#3546CA]">Score</span>
          </h1>

          <p className="mt-1.5 max-w-[540px] text-center text-[13.5px] font-normal leading-[20px] text-[#475569]">
            Thank you for taking the proctored evaluation. Your answers, code solutions, and score diagnostics have been securely recorded.
          </p>

          {/* Section - Evaluated Score Banner */}
          <section className="mt-4 flex w-full flex-col items-center justify-center rounded-[16px] border border-[#E2E8F0] bg-[#E8EAFF] p-5 text-center">
            <div className="flex flex-col items-center gap-2.5">
              <span className="inline-flex items-center rounded-full border border-[#D6DFFF] bg-[#E8EDFF] px-3 py-1 text-[11px] font-medium uppercase leading-[16px] tracking-[0.05em] text-[#0F1F4B]">
                YOUR EVALUATED ASSESSMENT SCORE
              </span>

              <div className="flex items-baseline justify-center gap-2">
                <span className="text-[36px] font-bold leading-[42px] tracking-[-0.0208em] text-[#3546CA]">
                  {earnedPoints}
                </span>
                <span className="text-[22px] font-semibold leading-[28px] tracking-[-0.0104em] text-[#475569]">
                  / {totalPoints} Pts
                </span>
              </div>

              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#D6DFFF] bg-white px-3 py-1 text-[12.5px] font-medium leading-[18px] text-[#0F1F4B]">
                <img
                  src="/contests/score/icon-accuracy.svg"
                  alt=""
                  className="size-4 object-contain"
                />
                {accuracyPercent}% Accuracy
              </span>
            </div>
          </section>

          {/* Section - Candidate Submission Receipt */}
          <section className="mt-4 w-full rounded-[16px] border border-[#E2E8F0] bg-white p-4">
            <div className="flex items-center gap-2 border-b border-[#E2E8F0] pb-2.5">
              <img
                src="/contests/score/icon-receipt.svg"
                alt=""
                className="size-[16px] object-contain"
              />
              <h2 className="text-[13px] font-semibold uppercase leading-[18px] tracking-[0.05em] text-[#0F1F4B]">
                CANDIDATE SUBMISSION RECEIPT
              </h2>
            </div>

            <div className="grid grid-cols-1 gap-x-8 sm:grid-cols-2">
              <div className="flex items-center gap-3 border-b border-[#E2E8F0] py-2.5">
                <img
                  src="/contests/score/icon-user.svg"
                  alt=""
                  className="size-[16px] shrink-0 object-contain"
                />
                <div className="flex min-w-0 flex-col">
                  <span className="text-[11.5px] font-medium leading-[16px] text-[#64748B]">
                    Candidate Name
                  </span>
                  <span className="truncate text-[13.5px] font-semibold leading-[20px] text-[#0F172A]">
                    {candidateName}
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-3 border-b border-[#E2E8F0] py-2.5">
                <img
                  src="/contests/score/icon-email.svg"
                  alt=""
                  className="size-[16px] shrink-0 object-contain"
                />
                <div className="flex min-w-0 flex-col">
                  <span className="text-[11.5px] font-medium leading-[16px] text-[#64748B]">
                    Email
                  </span>
                  <span className="truncate text-[13.5px] font-semibold leading-[20px] text-[#0F172A]">
                    {candidateEmail}
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-3 border-b border-[#E2E8F0] py-2.5 sm:border-b-0">
                <img
                  src="/contests/score/icon-roll.svg"
                  alt=""
                  className="size-[16px] shrink-0 object-contain"
                />
                <div className="flex min-w-0 flex-col">
                  <span className="text-[11.5px] font-medium leading-[16px] text-[#64748B]">
                    Candidate ID / Roll
                  </span>
                  <span className="truncate font-mono text-[13.5px] font-medium leading-[20px] text-[#0F172A]">
                    {candidateRoll}
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-3 py-2.5">
                <img
                  src="/contests/score/icon-ref.svg"
                  alt=""
                  className="size-[16px] shrink-0 object-contain"
                />
                <div className="flex min-w-0 flex-col">
                  <span className="text-[11.5px] font-medium leading-[16px] text-[#64748B]">
                    Submission Ref
                  </span>
                  <span className="truncate font-mono text-[13.5px] font-medium leading-[20px] text-[#0F172A]">
                    {submissionRef}
                  </span>
                </div>
              </div>
            </div>
          </section>

          {/* Section - Question Summary Strip */}
          <section className="mt-3 flex w-full flex-wrap items-center justify-between gap-3 rounded-[16px] border border-[#E2E8F0] bg-white p-3">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#E6F7EF] px-3 py-1 text-[12.5px] font-medium leading-[18px] text-[#0F1F4B]">
                <span className="flex size-4 items-center justify-center rounded-full bg-[#16A34A]">
                  <img
                    src="/contests/score/icon-answered.svg"
                    alt=""
                    className="size-2.5 object-contain"
                  />
                </span>
                Answered: {answeredCount} / {totalProblems}
              </span>

              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FFF7E6] px-3 py-1 text-[12.5px] font-medium leading-[18px] text-[#0F172A]">
                <span className="flex size-4 items-center justify-center rounded-full bg-[#F97316]">
                  <img
                    src="/contests/score/icon-unanswered.svg"
                    alt=""
                    className="size-2 object-contain"
                  />
                </span>
                Unanswered: {unansweredCount}
              </span>

              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#EEF0FF] px-3 py-1 text-[12.5px] font-medium leading-[18px] text-[#0F1F4B]">
                <img
                  src="/contests/score/icon-review-badge.svg"
                  alt=""
                  className="size-4 object-contain"
                />
                Marked for Review: {reviewCount}
              </span>
            </div>

            <div className="flex flex-col items-end">
              <span className="text-[11.5px] font-medium leading-[16px] text-[#64748B]">
                Total Marks
              </span>
              <span className="text-[13.5px] font-semibold leading-[20px] text-[#0F172A]">
                {earnedPoints} / {totalPoints} Pts
              </span>
            </div>
          </section>

          {/* Action Button */}
          <div className="mt-5 flex w-full justify-center">
            <ContestNavButton
              href={STUDENT_CONTESTS_PATH}
              className="inline-flex h-[44px] w-full max-w-[369px] items-center justify-center rounded-[10px] bg-[#3546CA] px-8 text-[14px] font-semibold leading-[20px] text-white transition-colors hover:bg-[#2c3bb0]"
            >
              Close Test Window
            </ContestNavButton>
          </div>
        </div>
      </div>
    </StudentPortalShell>
  );
}
