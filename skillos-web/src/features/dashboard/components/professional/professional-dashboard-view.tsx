"use client";

import { useState, useMemo } from "react";
import { toast } from "sonner";
import { ProfessionalHeroBanner } from "./professional-hero-banner";
import { TodaysFocusCard } from "./todays-focus-card";
import { AICoachCard } from "./ai-coach-card";
import { SkillGraphRadarCard } from "./skill-graph-radar-card";
import { SkillPassportCard } from "./skill-passport-card";
import { PracticeStreakCard } from "./practice-streak-card";
import { PortfolioProjectsSection } from "./portfolio-projects-section";
import { LeaderboardCard } from "./leaderboard-card";
import { SavedCoursesCard } from "./saved-courses-card";
import { CertificatesEarnedCard } from "./certificates-earned-card";
import { ReferFriendCard } from "./refer-friend-card";
import { FooterActivityTrio } from "./footer-activity-trio";
import {
  ContinueSkillSpotlightRow,
  QuickShortcutsCard,
  ReadinessAndActivityBento,
} from "./dashboard-bento-sections";
import {
  ContestsForYouCard,
  LastActivityCard,
} from "./last-activity-and-contests";
import { CareerRoadmapCard } from "./career-roadmap-card";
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
  const coursesQuery = useCourses({ page: 1, pageSize: 3 });
  const enrolledCoursesQuery = useEnrolledCourses();
  const learningProgressQuery = useLearningProgressSummary();
  const universityCoursesQuery = useUniversityCourses(
    { universityId: universityId ?? undefined, page: 1, pageSize: 1 },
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
    <div className="flex w-full min-w-0 flex-col">
      {/* 1. Full-width Hero Greeting, Career Goal, Readiness Score & Streak Strip */}
      <section aria-label="Overview & Career Goal" className="w-full min-w-0">
        <ProfessionalHeroBanner
          learnerName={learnerName || data.learnerName}
          careerGoals={careerGoals}
          selectedGoalId={activeGoalId}
          onGoalChange={handleGoalChange}
          readinessScore={data.readinessScore}
          isUniversityStudent={Boolean(universityId)}
          programName={universityCoursesQuery.data?.programmeName}
        />
      </section>

      <div className="mx-auto flex w-full max-w-[1260px] min-w-0 flex-col gap-6 sm:gap-7 px-4 py-6 sm:px-6 pb-12 overflow-x-hidden">

        {/* 1.5 & 2. Asymmetric Bento Grid: Left (Roadmap + Last Activity) | Right (Taller Contests + Boxless Shortcuts) */}
        <section
          aria-label="Roadmap, activity, contests, and quick shortcuts"
          className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1fr)_320px] lg:gap-6 min-w-0"
        >
          {/* Left column */}
          <div className="flex min-w-0 flex-col gap-6">
            <div className="shrink-0">
              <CareerRoadmapCard
                goalLabel={activeGoalLabel}
                roadmap={roadmapQuery.data}
                isLoading={roadmapQuery.isLoading}
                skills={data.skillGraph}
              />
            </div>
            <div className="flex-1 min-w-0">
              <LastActivityCard
                enrolledCourses={enrolledCoursesQuery.data ?? []}
                suggestedCourses={coursesQuery.data?.items ?? []}
                progressPercent={learningProgressQuery.data?.progressPercent ?? 0}
                isCoursesLoading={enrolledCoursesQuery.isLoading}
              />
            </div>
          </div>

          {/* Right column */}
          <div className="flex min-w-0 flex-col justify-between gap-6">
            <div className="shrink-0 min-w-0">
              <ContestsForYouCard
                contests={contestsQuery.data?.items ?? []}
                isContestsLoading={contestsQuery.isLoading}
              />
            </div>
            <div className="shrink-0 min-w-0">
              <QuickShortcutsCard />
            </div>
          </div>
        </section>

        {/* 3. Dark Navy KPIs + Quick Shortcuts + Today's Focus + Weekly Line Chart */}
        <section aria-label="Today's Focus and Activity Overview" className="min-w-0">
          <ReadinessAndActivityBento
            tasks={data.focusTasks}
            streak={data.streak}
            certificatesCount={data.certificates.totalCount}
            analytics={analyticsQuery.data}
          />
        </section>

        {/* 4. Full-width Dark Navy Activity Heatmap */}
        <section aria-label="Activity Heatmap" className="min-w-0">
          <PracticeStreakCard streak={data.streak} />
        </section>

        {/* 5. Balanced 2-Column Row: Skill Balance + Verdicts */}
        <section aria-label="Skills and Verdicts" className="min-w-0">
          <ContinueSkillSpotlightRow
            skills={data.skillGraph}
            analytics={analyticsQuery.data}
          />
        </section>

        {/* 6. Leaderboard & Saved Courses (spacious 2-column row) */}
        <section
          aria-label="Leaderboard & Bookmarked Courses"
          className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:gap-6"
        >
          <LeaderboardCard
            globalRank={data.leaderboard.globalRank}
            friendsRank={data.leaderboard.friendsRank}
          />
          <SavedCoursesCard courses={data.savedCourses} />
        </section>

        {/* 7. Certificates Earned & Refer a Friend (spacious 2-column row) */}
        <section
          aria-label="Achievements & Referral"
          className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:gap-6"
        >
          <CertificatesEarnedCard certificates={data.certificates} />
          <ReferFriendCard referral={data.referral} />
        </section>

        {/* 8. Bottom Trio: Community Discussions, Upcoming Events & Learning Stats */}
        <section aria-label="Community, Events and Learning Overview">
          <FooterActivityTrio
            communityTopics={data.communityTopics}
            upcomingEvents={data.upcomingEvents}
            learningStats={data.learningStats}
          />
        </section>
      </div>
    </div>
  );
}

