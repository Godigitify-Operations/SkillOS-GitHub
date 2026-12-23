import {
  CODE_STUDIO_PROBLEM_SOLVING_PATH,
  STUDENT_CONTESTS_PATH,
  courseDetailsPath,
  problemSolvingPath,
} from "@/lib/routes";
import type { CourseSummaryDto } from "@/services/courses-api";
import type {
  LearnerContestAnalytics,
  LearnerContestCard,
  LearnerLeaderboardRow,
} from "@/services/learner-contests-api";
import type { SkillPassportResponse } from "@/services/types/skill-passport-types";
import type {
  AICoachRecommendation,
  BookmarkedCourse,
  CareerGoal,
  FocusTask,
  LeaderboardRank,
  ScheduledEvent,
  SkillProficiency,
  StreakInfo,
  WorkingProfessionalDashboardData,
} from "../types/professional-dashboard";

const WEEK_DAYS: StreakInfo["weeklyActivity"][number]["day"][] = [
  "Mon",
  "Tue",
  "Wed",
  "Thu",
  "Fri",
  "Sat",
  "Sun",
];

function getUtcDateKey(date: Date): string {
  return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, "0")}-${String(date.getUTCDate()).padStart(2, "0")}`;
}

function deriveStreak(analytics?: LearnerContestAnalytics): StreakInfo {
  const activeDates = new Set<string>();
  const activityByDate: Record<string, number> = {};
  let totalSubmissions = 0;

  for (const report of analytics?.recentReports ?? []) {
    const dt = new Date(report.attemptDateIso);
    if (!Number.isNaN(dt.getTime())) {
      const key = getUtcDateKey(dt);
      activeDates.add(key);
      activityByDate[key] = (activityByDate[key] ?? 0) + 1;
      totalSubmissions += 1;
    }
  }

  const now = new Date();
  const todayUtc = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
  const utcDay = now.getUTCDay(); // 0 = Sun .. 6 = Sat
  const mondayOffset = utcDay === 0 ? -6 : 1 - utcDay;
  const monday = new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + mondayOffset),
  );

  const weeklyActivity = WEEK_DAYS.map((day, index) => {
    const dayDate = new Date(monday);
    dayDate.setUTCDate(monday.getUTCDate() + index);
    return {
      day,
      completed: activeDates.has(getUtcDateKey(dayDate)),
    };
  });

  let currentStreakDays = 0;
  const cursor = new Date(todayUtc);
  if (!activeDates.has(getUtcDateKey(cursor))) {
    cursor.setUTCDate(cursor.getUTCDate() - 1);
  }
  while (activeDates.has(getUtcDateKey(cursor))) {
    currentStreakDays += 1;
    cursor.setUTCDate(cursor.getUTCDate() - 1);
  }

  // Compute max streak & active days in the past 365 days
  let maxStreakDays = 0;
  let running = 0;
  let totalActiveDays = 0;
  for (let i = 364; i >= 0; i--) {
    const d = new Date(todayUtc);
    d.setUTCDate(todayUtc.getUTCDate() - i);
    const key = getUtcDateKey(d);
    if (activeDates.has(key)) {
      totalActiveDays += 1;
      running += 1;
      if (running > maxStreakDays) maxStreakDays = running;
    } else {
      running = 0;
    }
  }

  return {
    currentStreakDays,
    maxStreakDays,
    totalActiveDays,
    totalSubmissions,
    activityByDate,
    weeklyActivity,
  };
}

function deriveSkillGraph(
  passport?: SkillPassportResponse,
  analytics?: LearnerContestAnalytics,
): SkillProficiency[] {
  if (passport?.skillGraph && passport.skillGraph.length > 0) {
    return passport.skillGraph.map((item) => ({
      skill: item.skill,
      percentage: item.percentage,
    }));
  }
  if (analytics?.skillMastery && analytics.skillMastery.length > 0) {
    return analytics.skillMastery.map((item) => ({
      skill: item.skill,
      percentage: item.accuracyPercent,
    }));
  }
  return [];
}

function deriveReadinessScore(
  skillGraph: SkillProficiency[],
  passport?: SkillPassportResponse,
  analytics?: LearnerContestAnalytics,
) {
  const skillAvg =
    skillGraph.length > 0
      ? skillGraph.reduce((sum, s) => sum + s.percentage, 0) / skillGraph.length
      : null;

  const contestScore =
    analytics && analytics.completedCount > 0 ? analytics.averageScorePercent : null;

  let percentage = 0;
  if (skillAvg !== null && contestScore !== null) {
    percentage = Math.round((skillAvg + contestScore) / 2);
  } else if (skillAvg !== null) {
    percentage = Math.round(skillAvg);
  } else if (contestScore !== null) {
    percentage = Math.round(contestScore);
  }

  const changePercentage =
    analytics?.growthPercent ?? passport?.recentPerformance?.monthlyGrowthPercent ?? 0;

  return {
    percentage: Math.max(0, Math.min(100, percentage)),
    changePercentage,
    label: "Readiness Score",
  };
}

function deriveFocusTasks(
  contests: LearnerContestCard[],
  courses: CourseSummaryDto[],
): FocusTask[] {
  const tasks: FocusTask[] = [];

  for (const contest of contests.filter((c) => c.phase === "live" || c.phase === "upcoming").slice(0, 2)) {
    tasks.push({
      id: `contest-${contest.id}`,
      title: contest.title,
      subtitle: `${contest.problemsCount} problems · ${contest.durationMinutes} mins`,
      type: "challenge",
      badge: {
        label: contest.phase === "live" ? "Live" : "Upcoming",
        variant: contest.phase === "live" ? "emerald" : "blue",
      },
      ctaLabel: contest.studentAction === "proceed" ? "Continue" : "View Contest",
      ctaHref: STUDENT_CONTESTS_PATH,
    });
  }

  for (const course of courses.slice(0, Math.max(0, 3 - tasks.length))) {
    tasks.push({
      id: `course-${course.id}`,
      title: course.title,
      subtitle: `${course.totalLessons} lessons · ${course.totalHours}h`,
      type: "lesson",
      badge: {
        label: course.difficultyLevel || "Course",
        variant: "amber",
      },
      ctaLabel: "Explore",
      ctaHref: courseDetailsPath(course.slug),
    });
  }

  return tasks;
}

function deriveAiCoach(
  skillGraph: SkillProficiency[],
  activeGoalLabel?: string,
): AICoachRecommendation {
  const sorted = [...skillGraph].sort((a, b) => a.percentage - b.percentage);
  const weakest = sorted[0];

  if (weakest) {
    return {
      title: `Strengthen ${weakest.skill}`,
      description: `Your ${weakest.skill} proficiency is currently ${weakest.percentage}%. Practice targeted problems to boost your readiness.`,
      recommendedProblemsCount: 5,
      targetTopic: weakest.skill,
      ctaLabel: `Practice ${weakest.skill}`,
      ctaHref: problemSolvingPath({ topic: weakest.skill.toLowerCase() }),
    };
  }

  const goal = activeGoalLabel || "problem-solving";
  return {
    title: `Build ${goal} foundations`,
    description: "Complete practice challenges and contests to generate personalized skill recommendations.",
    recommendedProblemsCount: 5,
    targetTopic: goal,
    ctaLabel: "Start Practicing",
    ctaHref: CODE_STUDIO_PROBLEM_SOLVING_PATH,
  };
}

function formatEventDateBadge(iso: string): { badge: string; timeLabel: string } {
  const dt = new Date(iso);
  if (Number.isNaN(dt.getTime())) {
    return { badge: "TBD", timeLabel: "Scheduled" };
  }
  const badge = dt.toLocaleDateString("en-US", { month: "short", day: "numeric" }).toUpperCase();
  const timeLabel = dt.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });
  return { badge, timeLabel };
}

export function buildProfessionalDashboardData(params: {
  learnerName: string;
  careerGoals: CareerGoal[];
  activeGoalId: string;
  passport?: SkillPassportResponse;
  analytics?: LearnerContestAnalytics;
  contests?: LearnerContestCard[];
  leaderboardRows?: LearnerLeaderboardRow[];
  courses?: CourseSummaryDto[];
}): WorkingProfessionalDashboardData {
  const {
    learnerName,
    careerGoals,
    activeGoalId,
    passport,
    analytics,
    contests = [],
    leaderboardRows = [],
    courses = [],
  } = params;

  const skillGraph = deriveSkillGraph(passport, analytics);
  const readinessScore = deriveReadinessScore(skillGraph, passport, analytics);
  const activeGoalLabel = careerGoals.find((g) => g.id === activeGoalId)?.label;

  const verifiedSkills = (passport?.skillCategories ?? [])
    .flatMap((cat) => cat.skills)
    .map((s) => s.name);

  const myLeaderboardRow = leaderboardRows.find((r) => r.isCurrentUser);
  const globalRank: LeaderboardRank = {
    rank: myLeaderboardRow?.rank ?? passport?.stats.instituteRank ?? 0,
    userName: passport?.fullName || learnerName,
    points: myLeaderboardRow?.totalScore ?? passport?.stats.totalPoints ?? analytics?.totalXp ?? 0,
    isCurrentUser: true,
  };

  const savedCourses: BookmarkedCourse[] = courses.slice(0, 3).map((c) => ({
    id: c.id,
    title: c.title,
    lessonsCount: c.totalLessons,
    durationHours: c.totalHours,
    thumbnailUrl: c.thumbnailUrl ?? undefined,
    href: courseDetailsPath(c.slug),
  }));

  const upcomingEvents: ScheduledEvent[] = contests
    .filter((c) => c.phase === "upcoming" || c.phase === "live")
    .slice(0, 3)
    .map((c) => {
      const { badge, timeLabel } = formatEventDateBadge(c.startIso);
      return {
        id: c.id,
        dateBadge: badge,
        title: c.title,
        typeLabel: c.scope === "public" ? "Public Contest" : "Institute Contest",
        timeLabel: c.phase === "live" ? "Live Now" : timeLabel,
        href: STUDENT_CONTESTS_PATH,
      };
    });

  const liveOrUpcomingContest = contests.find(
    (c) => c.phase === "live" || c.phase === "upcoming",
  );

  const hour = new Date().getHours();
  const greetingTimeOfDay = hour < 12 ? "morning" : hour < 17 ? "afternoon" : "evening";

  return {
    learnerName: passport?.fullName || learnerName,
    greetingTimeOfDay,
    careerGoals,
    selectedCareerGoalId: activeGoalId,
    readinessScore,
    focusTasks: deriveFocusTasks(contests, courses),
    aiCoach: deriveAiCoach(skillGraph, activeGoalLabel),
    skillGraph,
    skillPassport: {
      name: passport?.fullName || learnerName,
      verifiedSkills: verifiedSkills.slice(0, 4),
      additionalSkillsCount: Math.max(0, verifiedSkills.length - 4),
      profileHandle: passport?.publicHandle || "not-set",
      shareUrl: passport?.shareUrl || "",
    },
    streak: deriveStreak(analytics),
    dailyChallenge: liveOrUpcomingContest
      ? {
          id: liveOrUpcomingContest.id,
          title: liveOrUpcomingContest.title,
          category: liveOrUpcomingContest.category || "Contest",
          solveHref: STUDENT_CONTESTS_PATH,
        }
      : {
          id: "practice-studio",
          title: "Explore Problem Solving Arena",
          category: activeGoalLabel || "Algorithms",
          solveHref: CODE_STUDIO_PROBLEM_SOLVING_PATH,
        },
    portfolioProjects: [],
    leaderboard: {
      globalRank,
      friendsRank: {
        rank: 0,
        userName: passport?.fullName || learnerName,
        points: globalRank.points,
        isCurrentUser: true,
      },
    },
    savedCourses,
    certificates: {
      totalCount: passport?.certifications.length ?? 0,
      ctaLabel: "View certificates",
    },
    referral: {
      title: "Refer a friend",
      description: "Invite peers to join SkillOS and grow your learning network.",
      ctaLabel: "Copy referral link",
    },
    communityTopics: [],
    upcomingEvents,
    learningStats: {
      certificatesEarned: passport?.certifications.length ?? 0,
    },
  };
}
