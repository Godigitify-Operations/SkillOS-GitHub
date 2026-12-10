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
import { useSaveOnboardingStepMutation } from "@/features/onboarding/data/queries";
import { useMySkillPassport } from "@/features/skill-passport/data/queries";
import {
  useLearnerContestAnalyticsQuery,
  useLearnerContestsQuery,
} from "@/features/contests/hooks/use-learner-contests";
import { useCourses, useUniversityCourses } from "@/features/courses/hooks/use-courses";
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

      {/* 2. Today's Focus & AI Coach */}
      <section
        aria-label="Daily Priorities"
        className="grid min-w-0 grid-cols-1 gap-6 lg:grid-cols-[1.42fr_1fr] items-stretch"
      >
        <TodaysFocusCard tasks={data.focusTasks} />
        <AICoachCard recommendation={data.aiCoach} />
      </section>

      {/* 3. Skill Graph & Skill Passport™ */}
      <section
        aria-label="Skills & Verified Credentials"
        className="grid min-w-0 grid-cols-1 gap-6 lg:grid-cols-[1.42fr_1fr] items-stretch"
      >
        <SkillGraphRadarCard skills={data.skillGraph} />
        <SkillPassportCard passport={data.skillPassport} />
      </section>

      {/* 4. Practice & Streak Tracker */}
      <section aria-label="Practice Arena & Daily Streak">
        <PracticeStreakCard challenge={data.dailyChallenge} streak={data.streak} />
      </section>

      {/* 5. Portfolio Projects */}
      <section aria-label="Portfolio Projects">
        <PortfolioProjectsSection projects={data.portfolioProjects} />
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

