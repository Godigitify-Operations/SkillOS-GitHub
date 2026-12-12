"use client";

import { ContestNavButton } from "./contest-nav-button";
import { StudentPortalShell } from "@/components/layout/student-portal-shell";
import {
  STUDENT_CONTESTS_PATH,
  STUDENT_SKILL_PASSPORT_PATH,
} from "@/lib/routes";

export function ContestSubmittedPage({ slug }: { slug: string }) {

  return (
    <StudentPortalShell brandHref={STUDENT_CONTESTS_PATH}>
      <div className="flex min-h-[calc(100vh-84px)] flex-col items-center justify-center bg-[#F8FAFC] px-4 py-6 text-[#0F172A]">
        <div className="flex w-full max-w-[869px] flex-col items-center rounded-[26px] border border-[#D8D8D8] bg-white px-6 py-8 shadow-[0px_4px_24px_-4px_rgba(15,23,42,0.06)] lg:py-10">
          <img
            src="/contests/submitted/test-submitted.svg"
            alt="Test submitted confirmation"
            className="mb-3 h-auto w-full max-w-[330px] object-contain lg:max-w-[370px]"
          />

          <h1 className="text-center text-[30px] font-bold leading-[38px] tracking-[-0.0208em] text-[#0F172A] lg:text-[36px] lg:leading-[44px]">
            Test Submitted <span className="text-[#3546CA]">Successfully!</span>
          </h1>

          <p className="mb-6 mt-1 text-center text-[14px] font-normal leading-[22px] text-[#475569]">
            Your responses have been recorded.
          </p>

          <div className="flex w-full max-w-[344px] flex-col gap-4">
            <ContestNavButton
              href={`/contests/${encodeURIComponent(slug)}/score`}
              className="inline-flex h-[46px] w-full items-center justify-center rounded-[10px] bg-[#3546CA] px-8 text-[14px] font-semibold leading-[20px] text-white transition-colors hover:bg-[#2c3bb0]"
            >
              View Assessment Score
            </ContestNavButton>

            <ContestNavButton
              href={STUDENT_SKILL_PASSPORT_PATH}
              className="inline-flex h-[46px] w-full items-center justify-center rounded-[10px] border border-[#3546CA]/40 bg-white px-6 text-[14px] font-semibold leading-[20px] text-[#3546CA] transition-colors hover:bg-[#E8EDFF]/50"
            >
              View Skills Graph
            </ContestNavButton>
          </div>
        </div>
      </div>
    </StudentPortalShell>
  );
}
