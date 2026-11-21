"use client";

import { useState, useMemo, useEffect } from "react";
import { toast } from "sonner";
import { MOCK_PROFESSIONAL_DASHBOARD } from "../../data/mock-professional-dashboard";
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
import { saveOnboardingStep } from "@/services/app-onboarding-api";
import type { CareerGoal } from "../../types/professional-dashboard";

interface ProfessionalDashboardViewProps {
  learnerName?: string;
  initialCareerGoal?: string;
  selectedRoles?: string[];
}

export function ProfessionalDashboardView({
  learnerName,
  initialCareerGoal,
  selectedRoles,
}: ProfessionalDashboardViewProps = {}) {
  const data = MOCK_PROFESSIONAL_DASHBOARD;

  // Build career goals: ONLY show roles selected during onboarding!
  const careerGoals: CareerGoal[] = useMemo(() => {
    // 1. If learner selected specific roles during onboarding, show ONLY those!
    if (selectedRoles && selectedRoles.length > 0) {
      return selectedRoles.map((role) => ({
        id: role,
        label: role,
        category: "Selected Goal",
      }));
    }

    // 2. If single initialCareerGoal is provided, parse and show ONLY selected role(s)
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

    // 3. Fallback to default mock career goals only if nothing was set during onboarding
    return data.careerGoals;
  }, [selectedRoles, initialCareerGoal, data.careerGoals]);

  const defaultGoalId = useMemo(() => {
    if (initialCareerGoal) {
      const match = careerGoals.find(
        (g) =>
          g.label.toLowerCase() === initialCareerGoal.toLowerCase() ||
          g.id.toLowerCase() === initialCareerGoal.toLowerCase()
      );
      if (match) return match.id;
    }
    return careerGoals[0]?.id || data.selectedCareerGoalId;
  }, [careerGoals, initialCareerGoal, data.selectedCareerGoalId]);

  const [selectedGoalId, setSelectedGoalId] = useState(defaultGoalId);

  useEffect(() => {
    if (careerGoals.length > 0) {
      const match = initialCareerGoal
        ? careerGoals.find(
            (g) =>
              g.label.toLowerCase() === initialCareerGoal.toLowerCase() ||
              g.id.toLowerCase() === initialCareerGoal.toLowerCase()
          )
        : null;
      setSelectedGoalId(match ? match.id : careerGoals[0].id);
    }
  }, [initialCareerGoal, careerGoals]);

  const handleGoalChange = async (goalId: string) => {
    setSelectedGoalId(goalId);
    const chosen = careerGoals.find((g) => g.id === goalId);
    const roleLabel = chosen ? chosen.label : goalId;
    try {
      await saveOnboardingStep({ targetRole: roleLabel });
      toast.success(`Career goal updated to ${roleLabel}`);
    } catch {
      // Optimistic update remains in place
    }
  };

  return (
    <div className="flex flex-col gap-6 sm:gap-8 pb-12">
      {/* 1. Hero Greeting, Career Goal & Readiness Score Banner */}
      <section aria-label="Overview & Career Goal">
        <ProfessionalHeroBanner
          learnerName={learnerName || data.learnerName}
          careerGoals={careerGoals}
          selectedGoalId={selectedGoalId}
          onGoalChange={handleGoalChange}
          readinessScore={data.readinessScore}
        />
      </section>

      {/* 2. Today's Focus & AI Coach */}
      <section
        aria-label="Daily Priorities"
        className="grid grid-cols-1 gap-6 lg:grid-cols-[1.42fr_1fr] items-stretch"
      >
        <TodaysFocusCard tasks={data.focusTasks} />
        <AICoachCard recommendation={data.aiCoach} />
      </section>

      {/* 3. Skill Graph & Skill Passport™ */}
      <section
        aria-label="Skills & Verified Credentials"
        className="grid grid-cols-1 gap-6 lg:grid-cols-[1.42fr_1fr] items-stretch"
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

