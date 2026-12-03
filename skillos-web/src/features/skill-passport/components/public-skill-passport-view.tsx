"use client";

import Image from "next/image";
import Link from "next/link";
import { AlertCircle, Link2, Lock, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { LANDING_PATH } from "@/lib/routes";
import type { SkillPassportResponse } from "@/services/types/skill-passport-types";
import { AllSkillsCard } from "./all-skills-card";
import { CertificationsBadgesCard } from "./certifications-badges-card";
import { PassportProfileBanner } from "./passport-profile-banner";
import { PassportSkillGraphCard } from "./passport-skill-graph-card";
import { PerformanceAchievementsRow } from "./performance-achievements-row";

interface PublicSkillPassportViewProps {
  passport?: SkillPassportResponse | null;
  status: "ok" | "private" | "not_found" | "error";
  handle: string;
}

export function PublicSkillPassportView({
  passport,
  status,
  handle,
}: PublicSkillPassportViewProps) {
  const handleCopyCurrentLink = async () => {
    const url =
      typeof window !== "undefined"
        ? window.location.href
        : passport?.shareUrl ?? "";
    if (!url) return;
    try {
      await navigator.clipboard.writeText(url);
      toast.success("Public Skill Passport link copied!");
    } catch {
      toast.info(`Passport Link: ${url}`);
    }
  };

  return (
    <div className="min-h-screen bg-portal-canvas">
      {/* Minimal Public Header */}
      <header className="sticky top-0 z-30 border-b border-border bg-card/95 backdrop-blur-xs">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <Link href={LANDING_PATH} className="flex items-center gap-2.5">
            <Image
              src="/brand/techlearns-logo.svg"
              alt="Techlearns"
              width={144}
              height={34}
              priority
              className="h-8 w-auto object-contain"
            />
          </Link>

          <div className="flex items-center gap-2.5">
            <span className="hidden items-center gap-1.5 rounded-full border border-course-green-border bg-status-success-soft px-3 py-1 text-xs font-semibold text-course-green-btn sm:inline-flex">
              <ShieldCheck className="size-3.5" />
              Verified Skill Passport™
            </span>

            {status === "ok" && (
              <button
                type="button"
                onClick={handleCopyCurrentLink}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-border bg-card px-3.5 text-xs font-semibold text-brand-deep shadow-2xs transition-colors hover:bg-muted/60 cursor-pointer"
              >
                <Link2 className="size-3.5 text-muted-foreground" />
                <span>Copy Link</span>
              </button>
            )}
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-7 sm:px-6 sm:py-8">
        {status === "private" ? (
          <div className="mx-auto max-w-lg rounded-2xl border border-amber-200 bg-card p-10 text-center shadow-xs">
            <div className="mx-auto mb-4 flex size-14 items-center justify-center rounded-full bg-status-warning-soft text-amber-600">
              <Lock className="size-6" />
            </div>
            <h1 className="text-lg font-bold text-brand-deep">
              This Skill Passport is Private
            </h1>
            <p className="mt-2 text-sm text-muted-foreground">
              The owner of <span className="font-semibold text-foreground">@{handle}</span> has set their Skill Passport visibility to private.
            </p>
            <Link
              href={LANDING_PATH}
              className="mt-6 inline-flex h-10 items-center justify-center rounded-full bg-portal-theme-blue px-6 text-xs font-semibold text-white transition-colors hover:bg-portal-theme-blue-hover"
            >
              Visit Techlearns
            </Link>
          </div>
        ) : status !== "ok" || !passport ? (
          <div className="mx-auto max-w-lg rounded-2xl border border-border bg-card p-10 text-center shadow-xs">
            <div className="mx-auto mb-4 flex size-14 items-center justify-center rounded-full bg-destructive/10 text-destructive">
              <AlertCircle className="size-6" />
            </div>
            <h1 className="text-lg font-bold text-brand-deep">
              Unable to Load Skill Passport
            </h1>
            <p className="mt-2 text-sm text-muted-foreground">
              Something went wrong while loading this Skill Passport. Please refresh and try again shortly.
            </p>
            <Link
              href={LANDING_PATH}
              className="mt-6 inline-flex h-10 items-center justify-center rounded-full bg-portal-theme-blue px-6 text-xs font-semibold text-white transition-colors hover:bg-portal-theme-blue-hover"
            >
              Go Home
            </Link>
          </div>
        ) : (
          <div className="flex flex-col gap-6 pb-10">
            <PassportProfileBanner
              fullName={passport.fullName}
              educationSummary={passport.educationSummary}
              titleBadge={passport.titleBadge}
              publicHandle={passport.publicHandle}
              shareUrl={passport.shareUrl}
              isPublic={passport.isPublic}
              isVerified={passport.isVerified}
              stats={passport.stats}
              readOnly
            />

            <CertificationsBadgesCard certifications={passport.certifications} />

            <PassportSkillGraphCard skills={passport.skillGraph} />

            <AllSkillsCard categories={passport.skillCategories} readOnly />

            <PerformanceAchievementsRow
              performance={passport.recentPerformance}
              achievements={passport.achievements}
            />
          </div>
        )}
      </main>
    </div>
  );
}
