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
  ReadinessAndActivityBento,
} from "./dashboard-bento-sections";
import { LastActivityAndContestsRow } from "./last-activity-and-contests";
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

    saveStepMutation.mutate(
      { targetRole: roleLabel },
      {
        onSuccess: () => toast.success(`Career goal updated to ${roleLabel}`),
      }
    );
  };

  return (
    <div className="flex w-full min-w-0 flex-col gap-6 sm:gap-8 pb-12 overflow-x-hidden">
      {/* 1. Hero Greeting, Career Goal & Readiness Score Banner */}
      <section aria-label="Overview & Career Goal" className="min-w-0">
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

      {/* 1.5 Your Last Activity & Contests */}
      <section aria-label="Your last activity and contests" className="min-w-0">
        <LastActivityAndContestsRow
          enrolledCourses={enrolledCoursesQuery.data ?? []}
          suggestedCourses={coursesQuery.data?.items ?? []}
          progressPercent={learningProgressQuery.data?.progressPercent ?? 0}
          contests={contestsQuery.data?.items ?? []}
          isCoursesLoading={enrolledCoursesQuery.isLoading}
          isContestsLoading={contestsQuery.isLoading}
        />
      </section>

      {/* 2. Asymmetric 5/7 Bento: Today's Focus + KPIs + Weekly Line Chart */}
      <section aria-label="Today's Focus and Activity Overview" className="min-w-0">
        <ReadinessAndActivityBento
          tasks={data.focusTasks}
          streak={data.streak}
          certificatesCount={data.certificates.totalCount}
          analytics={analyticsQuery.data}
        />
      </section>

      {/* 3. Full-width Activity Heatmap */}
      <section aria-label="Activity Heatmap" className="min-w-0">
        <PracticeStreakCard streak={data.streak} />
      </section>

      {/* 4. Balanced 2-Column Row: Skill Balance + Verdicts */}
      <section aria-label="Skills and Verdicts" className="min-w-0">
        <ContinueSkillSpotlightRow
          skills={data.skillGraph}
          analytics={analyticsQuery.data}
        />
      </section>

      {/* 6. Leaderboard & Saved Courses */}
      <section aria-label="Leaderboard & Bookmarked Courses" className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:gap-6">
        <LeaderboardCard
          globalRank={data.leaderboard.globalRank}
          friendsRank={data.leaderboard.friendsRank}
        />
        <SavedCoursesCard courses={data.savedCourses} />
      </section>

      {/* 7. Certificates Earned & Refer a Friend */}
      <section aria-label="Achievements & Referral" className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:gap-6">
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
  );
}

