"use client";

import { useState, useMemo } from "react";
import { toast } from "sonner";
import { ProfessionalHeroBanner } from "./professional-hero-banner";
import { TodaysFocusCard } from "./todays-focus-card";
import { AICoachCard } from "./ai-coach-card";
import { SkillGraphRadarCard } from "./skill-graph-radar-card";
import { SkillPassportCard } from "./skill-passport-card";
import { PortfolioProjectsSection } from "./portfolio-projects-section";
import { LeaderboardCard } from "./leaderboard-card";
import { StreakSidebarCard } from "./streak-sidebar-card";
import {
  CertificatesSidebarCard,
  CommunityDiscussionSidebarCard,
  SavedCoursesSidebarCard,
} from "./sidebar-quick-cards";
import "../../styles/dashboard-theme.css";
import {
  ContestsForYouCard,
  ContinueLearningCard,
  SuggestedCoursesCard,
} from "./last-activity-and-contests";
import { CareerRoadmapCard } from "./career-roadmap-card";
import { TestYourselfSection } from "./test-yourself-section";
import { useCareerRoadmap } from "../../hooks/use-career-roadmap";
import { useSaveOnboardingStepMutation } from "@/features/onboarding/data/queries";
import { useMySkillPassport } from "@/features/skill-passport/data/queries";
import {
  useLearnerContestAnalyticsQuery,
  useLearnerContestsQuery,
} from "@/features/contests/hooks/use-learner-contests";
import {
  useCourses,
  useEnrolledCourses,
  useLearningProgressSummary,
  useUniversityCourses,
} from "@/features/courses/hooks/use-courses";
import { buildProfessionalDashboardData } from "../../utils/map-learner-dashboard";
import type { CareerGoal } from "../../types/professional-dashboard";

interface ProfessionalDashboardViewProps {
  learnerName?: string;
  initialCareerGoal?: string;
  selectedRoles?: string[];
  universityId?: string | null;
}

export function ProfessionalDashboardView({
  learnerName,
  initialCareerGoal,
  selectedRoles,
  universityId,
}: ProfessionalDashboardViewProps = {}) {
  const passportQuery = useMySkillPassport();
  const analyticsQuery = useLearnerContestAnalyticsQuery({ range: "6m" });
  const contestsQuery = useLearnerContestsQuery({ pageSize: 6 });
  const coursesQuery = useCourses({ page: 1, pageSize: 12 });
  const enrolledCoursesQuery = useEnrolledCourses();
  const learningProgressQuery = useLearningProgressSummary();
  const universityCoursesQuery = useUniversityCourses(
    { universityId: universityId ?? undefined, page: 1, pageSize: 20 },
    Boolean(universityId),
  );

  // Build career goals from onboarding profile; fall back to a single default goal only if unset
  const careerGoals: CareerGoal[] = useMemo(() => {
    if (selectedRoles && selectedRoles.length > 0) {
      return selectedRoles.map((role) => ({
        id: role,
        label: role,
        category: "Selected Goal",
      }));
    }

    if (initialCareerGoal && initialCareerGoal.trim().length > 0) {
      const parsed = initialCareerGoal
        .split(",")
        .map((r) => r.trim())
        .filter(Boolean);
      if (parsed.length > 0) {
        return parsed.map((role) => ({
          id: role,
          label: role,
          category: "Selected Goal",
        }));
      }
    }

    return [];
  }, [selectedRoles, initialCareerGoal]);

  const defaultGoalId = useMemo(() => {
    if (initialCareerGoal) {
      const match = careerGoals.find(
        (g) =>
          g.label.toLowerCase() === initialCareerGoal.toLowerCase() ||
          g.id.toLowerCase() === initialCareerGoal.toLowerCase()
      );
      if (match) return match.id;
    }
    return careerGoals[0]?.id ?? "";
  }, [careerGoals, initialCareerGoal]);

  const [selectedGoalId, setSelectedGoalId] = useState<string | null>(null);
  const activeGoalId = selectedGoalId ?? defaultGoalId;
  const activeGoalLabel = careerGoals.find((g) => g.id === activeGoalId)?.label;
  const roadmapQuery = useCareerRoadmap(activeGoalLabel);
  const saveStepMutation = useSaveOnboardingStepMutation();

  const data = useMemo(
    () =>
      buildProfessionalDashboardData({
        learnerName: learnerName || "Learner",
        careerGoals,
        activeGoalId,
        passport: passportQuery.data,
        analytics: analyticsQuery.data,
        contests: contestsQuery.data?.items,
        courses: coursesQuery.data?.items,
      }),
    [
      learnerName,
      careerGoals,
      activeGoalId,
      passportQuery.data,
      analyticsQuery.data,
      contestsQuery.data?.items,
      coursesQuery.data?.items,
    ],
  );

  const handleGoalChange = (goalId: string) => {
    setSelectedGoalId(goalId);
    const chosen = careerGoals.find((g) => g.id === goalId);
    const roleLabel = chosen ? chosen.label : goalId;

    // Preserve all saved roles and move the selected one to the front as primary
    const existingRoles = careerGoals.map((g) => g.label);
    const reorderedRoles = [
      roleLabel,
      ...existingRoles.filter((r) => r.toLowerCase() !== roleLabel.toLowerCase()),
    ];

    saveStepMutation.mutate(
      { targetRole: roleLabel, targetRoles: reorderedRoles },
      {
        onSuccess: () => toast.success(`Career goal updated to ${roleLabel}`),
      }
    );
  };

  return (
    <div className="dashboard-theme font-fustat min-h-full w-full bg-[var(--dash-bg)] text-[var(--dash-text)]">
      <div className="mx-auto flex w-full max-w-[1260px] min-w-0 flex-col gap-6 sm:gap-8 px-4 py-6 sm:px-6 pb-12 overflow-x-hidden">
      {/* 1. Primary 2-Column Dashboard Layout */}
      <section
        aria-label="Overview, Roadmap, Streak, Leaderboard and Contests"
        className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_360px] lg:gap-14 xl:gap-20 min-w-0"
      >
        {/* Left Column: Hero Greeting + Roadmap + Recommended / Last Activity */}
        <div className="flex min-w-0 flex-col gap-7">
          <ProfessionalHeroBanner
            learnerName={learnerName || data.learnerName}
            careerGoals={careerGoals}
            selectedGoalId={activeGoalId}
            onGoalChange={handleGoalChange}
            readinessScore={data.readinessScore}
            isUniversityStudent={Boolean(universityId)}
            programName={universityCoursesQuery.data?.programmeName}
          />

          <CareerRoadmapCard
            goalLabel={activeGoalLabel}
            roadmap={roadmapQuery.data}
            isLoading={roadmapQuery.isLoading}
            skills={data.skillGraph}
            isUniversityStudent={Boolean(universityId)}
            universityCourses={universityCoursesQuery.data?.items?.items ?? []}
            isUniversityLoading={universityCoursesQuery.isLoading}
            programName={universityCoursesQuery.data?.programmeName}
          />

          <SuggestedCoursesCard
            courses={coursesQuery.data?.items ?? []}
            skills={data.skillGraph}
            goalLabel={activeGoalLabel}
            roadmap={roadmapQuery.data}
            isLoading={coursesQuery.isLoading}
          />

          <ContinueLearningCard
            enrolledCourses={enrolledCoursesQuery.data ?? []}
            progressPercent={learningProgressQuery.data?.progressPercent ?? 0}
            isLoading={enrolledCoursesQuery.isLoading}
          />

          <TestYourselfSection />
        </div>

        {/* Right Column: Streak + Contests + Leaderboard */}
        <div className="flex min-w-0 flex-col gap-5">
          <StreakSidebarCard streak={data.streak} />
          <ContestsForYouCard
            contests={contestsQuery.data?.items ?? []}
            isContestsLoading={contestsQuery.isLoading}
          />
          <LeaderboardCard
            globalRank={data.leaderboard.globalRank}
            friendsRank={data.leaderboard.friendsRank}
          />
          <SavedCoursesSidebarCard courses={data.savedCourses} />
          <CertificatesSidebarCard certificates={data.certificates} />
          <CommunityDiscussionSidebarCard />
        </div>
      </section>
      </div>
    </div>
  );
}

