"use client";

import { useState } from "react";
import { AlertCircle, RefreshCw } from "lucide-react";
import { toast } from "sonner";
import { StudentPageLayout } from "@/components/layout/student-page-layout";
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
    <SkeletonScreen label="Loading your Skill Passport" className="space-y-6 pb-12">
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1.08fr)_minmax(0,1fr)]">
        <Skeleton className="h-[240px] w-full rounded-2xl" />
        <Skeleton className="h-[240px] w-full rounded-2xl" />
      </div>
      <Skeleton className="h-[190px] w-full rounded-2xl" />
      <Skeleton className="h-[340px] w-full rounded-2xl" />
      <Skeleton className="h-[290px] w-full rounded-2xl" />
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Skeleton className="h-[210px] w-full rounded-2xl" />
        <Skeleton className="h-[210px] w-full rounded-2xl" />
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
  const [searchQuery, setSearchQuery] = useState("");

  return (
    <StudentPageLayout
      searchPlaceholder="Search skills, badges or technologies"
      searchValue={searchQuery}
      onSearchChange={setSearchQuery}
    >
      <AccessGate menu={MenuType.SkillPassport}>
        <SkillPassportContent searchQuery={searchQuery} />
      </AccessGate>
    </StudentPageLayout>
  );
}
