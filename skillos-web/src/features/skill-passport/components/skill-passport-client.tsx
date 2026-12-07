"use client";

import { useState } from "react";
import { AlertCircle, RefreshCw } from "lucide-react";
import { toast } from "sonner";
import { useLearnerSearch } from "@/components/layout/learner-shell";
import { AccessGate } from "@/components/shared/access-gate";
import { Skeleton } from "@/components/ui/skeleton";
import { SkeletonScreen } from "@/components/shared/skeleton-screen";
import { Button } from "@/components/ui/button";
import { useSession } from "@/lib/auth/use-session";
import { getErrorMessage } from "@/services/errors";
import { MenuType, PermissionType } from "@/services/types/enums";
import type { UpdatePassportSettingsRequest } from "@/services/types/skill-passport-types";
import {
  useMySkillPassport,
  useRemovePassportSkillMutation,
  useSyncPassportSkillsMutation,
  useUpdatePassportSettingsMutation,
} from "../data/queries";
import { PassportProfileBanner } from "./passport-profile-banner";
import { SharePassportCard } from "./share-passport-card";
import { CertificationsBadgesCard } from "./certifications-badges-card";
import { PassportSkillGraphCard } from "./passport-skill-graph-card";
import { AllSkillsCard } from "./all-skills-card";
import { PerformanceAchievementsRow } from "./performance-achievements-row";

function SkillPassportSkeleton() {
  return (
    <SkeletonScreen label="Loading your Skill Passport" className="flex flex-col gap-6 pb-12">
      {/* 1. Top Row: Profile Banner & Share Card */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1.08fr)_minmax(0,1fr)] items-stretch">
        <div className="flex flex-col justify-between rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs">
          <div className="flex items-start justify-between gap-4">
            <div className="flex items-center gap-4">
              <Skeleton className="size-16 shrink-0 rounded-full" />
              <div className="flex flex-col gap-2">
                <div className="flex items-center gap-2">
                  <Skeleton className="h-6 w-40 rounded-md" />
                  <Skeleton className="h-5 w-20 rounded-full" />
                </div>
                <Skeleton className="h-4 w-56 rounded" />
                <Skeleton className="h-5 w-32 rounded-full" />
              </div>
            </div>
            <Skeleton className="h-8 w-20 rounded-xl" />
          </div>
          <div className="mt-6 grid grid-cols-3 gap-3 border-t border-slate-100 pt-4">
            {Array.from({ length: 3 }).map((_, idx) => (
              <div key={idx} className="flex flex-col gap-1.5 rounded-xl bg-slate-50/70 p-3">
                <Skeleton className="h-5 w-12 rounded" />
                <Skeleton className="h-3 w-20 rounded" />
              </div>
            ))}
          </div>
        </div>

        <div className="flex flex-col justify-between rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs">
          <div className="flex items-center justify-between">
            <div className="flex flex-col gap-1.5">
              <Skeleton className="h-5 w-36 rounded-md" />
              <Skeleton className="h-3.5 w-52 rounded" />
            </div>
            <Skeleton className="h-6 w-16 rounded-full" />
          </div>
          <div className="mt-5 flex items-center gap-5">
            <Skeleton className="size-24 shrink-0 rounded-xl" />
            <div className="flex flex-1 flex-col gap-3">
              <Skeleton className="h-10 w-full rounded-xl" />
              <div className="flex gap-2">
                <Skeleton className="h-9 flex-1 rounded-xl" />
                <Skeleton className="h-9 flex-1 rounded-xl" />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* 2. Certifications & Badges */}
      <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs">
        <div className="flex items-center justify-between">
          <div className="flex flex-col gap-1.5">
            <Skeleton className="h-5 w-48 rounded-md" />
            <Skeleton className="h-3.5 w-64 rounded" />
          </div>
          <Skeleton className="h-6 w-20 rounded-full" />
        </div>
        <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 3 }).map((_, idx) => (
            <div key={idx} className="flex items-center gap-3 rounded-xl border border-slate-100 bg-slate-50/60 p-4">
              <Skeleton className="size-10 shrink-0 rounded-xl" />
              <div className="flex flex-1 flex-col gap-1.5">
                <Skeleton className="h-4 w-36 rounded" />
                <Skeleton className="h-3 w-24 rounded" />
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* 3. Skill Graph */}
      <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs">
        <div className="flex items-center justify-between">
          <div className="flex flex-col gap-1.5">
            <Skeleton className="h-5 w-36 rounded-md" />
            <Skeleton className="h-3.5 w-56 rounded" />
          </div>
          <Skeleton className="h-8 w-28 rounded-xl" />
        </div>
        <div className="mt-6 flex flex-col items-center justify-center gap-4 py-4">
          <Skeleton className="size-52 rounded-full" />
          <div className="flex flex-wrap justify-center gap-2">
            {Array.from({ length: 5 }).map((_, idx) => (
              <Skeleton key={idx} className="h-6 w-20 rounded-full" />
            ))}
          </div>
        </div>
      </div>

      {/* 4. All My Skills */}
      <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-col gap-1.5">
            <Skeleton className="h-5 w-32 rounded-md" />
            <Skeleton className="h-3.5 w-56 rounded" />
          </div>
          <Skeleton className="h-9 w-full rounded-xl sm:w-64" />
        </div>
        <div className="mt-5 flex flex-wrap gap-2">
          {Array.from({ length: 10 }).map((_, idx) => (
            <Skeleton key={idx} className="h-8 w-24 rounded-full" />
          ))}
        </div>
      </div>

      {/* 5. Recent Performance & Achievements */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {Array.from({ length: 2 }).map((_, cardIdx) => (
          <div key={cardIdx} className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs">
            <Skeleton className="h-5 w-44 rounded-md" />
            <div className="mt-4 flex flex-col gap-3">
              {Array.from({ length: 3 }).map((_, rowIdx) => (
                <div key={rowIdx} className="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50/60 p-3.5">
                  <div className="flex items-center gap-3">
                    <Skeleton className="size-8 rounded-lg" />
                    <div className="flex flex-col gap-1.5">
                      <Skeleton className="h-4 w-36 rounded" />
                      <Skeleton className="h-3 w-24 rounded" />
                    </div>
                  </div>
                  <Skeleton className="h-6 w-14 rounded-full" />
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </SkeletonScreen>
  );
}

function SkillPassportContent({ searchQuery }: { searchQuery: string }) {
  const [removingSkillId, setRemovingSkillId] = useState<string | null>(null);
  const { can } = useSession();

  const canEdit = can(MenuType.SkillPassport, PermissionType.Edit);

  const {
    data: passportData,
    isLoading,
    isError,
    error,
    refetch,
  } = useMySkillPassport();

  const syncSkillsMutation = useSyncPassportSkillsMutation();
  const removeSkillMutation = useRemovePassportSkillMutation();
  const updateSettingsMutation = useUpdatePassportSettingsMutation();

  const handleSyncSkills = async (skills: string[]) => {
    try {
      await syncSkillsMutation.mutateAsync(skills);
      toast.success("Skills updated on your Skill Passport.");
    } catch (err) {
      toast.error(getErrorMessage(err, "Failed to save skills."));
      throw err;
    }
  };

  const handleRemoveSkill = async (skillId: string) => {
    if (removingSkillId === skillId || removeSkillMutation.isPending) return;
    setRemovingSkillId(skillId);
    try {
      await removeSkillMutation.mutateAsync(skillId);
      toast.success("Skill removed from your passport.");
    } catch (err) {
      toast.error(getErrorMessage(err, "Failed to remove skill."));
    } finally {
      setRemovingSkillId((current) => (current === skillId ? null : current));
    }
  };

  const handleUpdateSettings = async (payload: UpdatePassportSettingsRequest) => {
    try {
      await updateSettingsMutation.mutateAsync(payload);
      toast.success("Skill Passport settings saved.");
    } catch (err) {
      toast.error(getErrorMessage(err, "Failed to update Skill Passport settings."));
      throw err;
    }
  };

  if (isLoading) {
    return <SkillPassportSkeleton />;
  }

  if (isError || !passportData) {
    return (
      <div className="flex flex-col items-center justify-center rounded-2xl border border-destructive/30 bg-card p-10 text-center shadow-xs">
        <div className="mb-3 flex size-12 items-center justify-center rounded-full bg-destructive/10 text-destructive">
          <AlertCircle className="size-6" />
        </div>
        <h2 className="text-base font-bold text-foreground">
          Unable to load your Skill Passport
        </h2>
        <p className="mt-1 max-w-md text-xs text-muted-foreground">
          {error instanceof Error ? error.message : "Please try again in a moment."}
        </p>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => refetch()}
          className="mt-4 gap-2"
        >
          <RefreshCw className="size-3.5" />
          <span>Retry</span>
        </Button>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6 pb-12">
      {/* 1. Top Row: Profile Banner & Share Skill Passport */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1.08fr)_minmax(0,1fr)] items-stretch">
        <PassportProfileBanner
          fullName={passportData.fullName}
          educationSummary={passportData.educationSummary}
          titleBadge={passportData.titleBadge}
          publicHandle={passportData.publicHandle}
          shareUrl={passportData.shareUrl}
          isPublic={passportData.isPublic}
          isVerified={passportData.isVerified}
          stats={passportData.stats}
          onUpdateSettings={canEdit ? handleUpdateSettings : undefined}
          isUpdating={updateSettingsMutation.isPending}
          readOnly={!canEdit}
        />
        <SharePassportCard
          shareUrl={passportData.shareUrl}
          publicHandle={passportData.publicHandle}
          fullName={passportData.fullName}
          isPublic={passportData.isPublic}
        />
      </div>

      {/* 2. Certifications & Badges (System-earned) */}
      <CertificationsBadgesCard
        certifications={passportData.certifications}
        searchQuery={searchQuery}
      />

      {/* 3. Skill Graph (System-calculated) */}
      <PassportSkillGraphCard skills={passportData.skillGraph} />

      {/* 4. All My Skills (Catalog Search & Role Recommendations) */}
      <AllSkillsCard
        categories={passportData.skillCategories}
        searchQuery={searchQuery}
        onSyncSkills={canEdit ? handleSyncSkills : undefined}
        onRemoveSkill={canEdit ? handleRemoveSkill : undefined}
        isSaving={syncSkillsMutation.isPending}
        removingSkillId={removingSkillId}
        readOnly={!canEdit}
      />

      {/* 5. Recent Performance & Achievements (System-calculated / earned) */}
      <PerformanceAchievementsRow
        performance={passportData.recentPerformance}
        achievements={passportData.achievements}
      />
    </div>
  );
}

export function SkillPassportClient() {
  const searchQuery = useLearnerSearch("Search skills, badges or technologies");

  return (
    <AccessGate menu={MenuType.SkillPassport}>
      <SkillPassportContent searchQuery={searchQuery} />
    </AccessGate>
  );
}
