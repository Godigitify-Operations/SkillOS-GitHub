"use client";

import type { CompleteOnboardingPayload } from "@/features/onboarding/schemas/onboarding";

interface Props {
  profile?: CompleteOnboardingPayload | null;
  userName?: string | null;
}

/**
 * University Student Dashboard
 *
 * Rendered when `profile.universityId` is set — i.e. the learner was invited
 * and activated via the institute-admin onboarding flow, as opposed to a
 * self-registered Working Professional learner.
 *
 * This is intentionally a placeholder; replace with the full university
 * curriculum / cohort view once the design is finalised.
 */
function formatStudentName(name?: string | null): string {
  if (!name?.trim()) return "Student";
  const trimmed = name.trim();
  if (trimmed.includes("@")) {
    const localPart = trimmed.split("@")[0];
    const firstWord = localPart.split(/[._-]/)[0];
    if (firstWord) {
      return firstWord.charAt(0).toUpperCase() + firstWord.slice(1);
    }
  }
  const first = trimmed.split(/\s+/)[0];
  return first ? first.charAt(0).toUpperCase() + first.slice(1) : trimmed;
}

export function UniversityStudentDashboard({ profile, userName }: Props) {
  const displayName = formatStudentName(userName);

  return (
    <div className="flex flex-col gap-6">
      <div className="rounded-2xl border border-slate-200/80 bg-white p-6 sm:p-8 shadow-xs">
        <div className="flex items-center gap-2">
          <span className="rounded-md bg-brand/10 px-2.5 py-1 text-xs font-semibold text-brand">
            {profile?.universityName || "University Student"}
          </span>
          {profile?.cohortId && (
            <span className="rounded-md bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-600">
              Academic Cohort
            </span>
          )}
        </div>
        <h1 className="mt-3 text-2xl font-bold text-slate-900">
          Welcome back, {displayName}!
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Access your enrolled university curriculum, cohort labs, and code studio assignments.
        </p>
      </div>
    </div>
  );
}
