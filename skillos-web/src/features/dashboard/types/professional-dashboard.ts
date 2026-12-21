export interface CareerGoal {
  id: string;
  label: string;
  category: string;
}

export interface ReadinessScore {
  percentage: number;
  changePercentage: number; // e.g. +4
  label: string;
}

export interface FocusTask {
  id: string;
  title: string;
  subtitle: string;
  type: "lesson" | "assignment" | "challenge";
  progressPercent?: number;
  badge?: {
    label: string;
    variant: "orange" | "amber" | "blue" | "emerald";
  };
  ctaLabel: string;
  ctaHref: string;
}

export interface AICoachRecommendation {
  title: string;
  description: string;
  recommendedProblemsCount: number;
  targetTopic: string;
  ctaLabel: string;
  ctaHref: string;
}

export interface SkillProficiency {
  skill: string;
  percentage: number;
}

export interface SkillPassportProfile {
  name: string;
  verifiedSkills: string[];
  additionalSkillsCount: number;
  profileHandle: string;
  shareUrl: string;
}

export interface StreakInfo {
  currentStreakDays: number;
  maxStreakDays?: number;
  totalActiveDays?: number;
  totalSubmissions?: number;
  // YYYY-MM-DD (UTC) -> count of activities/submissions
  activityByDate?: Record<string, number>;
  // Monday through Sunday activity status
  weeklyActivity: {
    day: "Mon" | "Tue" | "Wed" | "Thu" | "Fri" | "Sat" | "Sun";
    completed: boolean;
  }[];
}

export interface DailyChallenge {
  id: string;
  title: string;
  difficulty?: "Easy" | "Medium" | "Hard";
  category: string;
  solveHref: string;
}

export interface PortfolioProject {
  id: string;
  title: string;
  description: string;
  githubUrl?: string;
  technologies: string[];
}

export interface LeaderboardRank {
  rank: number;
  userName: string;
  points: number;
  isCurrentUser: boolean;
  avatarUrl?: string;
}

export interface BookmarkedCourse {
  id: string;
  title: string;
  lessonsCount: number;
  durationHours: number;
  thumbnailUrl?: string;
  href: string;
}

export interface CertificateOverview {
  totalCount: number;
  ctaLabel: string;
}

export interface ReferralPromo {
  title: string;
  description: string;
  ctaLabel: string;
}

export interface CommunityTopic {
  id: string;
  title: string;
  repliesCount: number;
  timeAgo: string;
  href: string;
}

export interface ScheduledEvent {
  id: string;
  dateBadge: string;
  title: string;
  typeLabel: string;
  timeLabel: string;
  href: string;
}

export interface LearningStatSummary {
  coursesCompleted?: number;
  hoursLearned?: number;
  certificatesEarned: number;
}

export interface WorkingProfessionalDashboardData {
  learnerName: string;
  greetingTimeOfDay: "morning" | "afternoon" | "evening";
  careerGoals: CareerGoal[];
  selectedCareerGoalId: string;
  readinessScore: ReadinessScore;
  focusTasks: FocusTask[];
  aiCoach: AICoachRecommendation;
  skillGraph: SkillProficiency[];
  skillPassport: SkillPassportProfile;
  streak: StreakInfo;
  dailyChallenge: DailyChallenge;
  portfolioProjects: PortfolioProject[];
  leaderboard: {
    globalRank: LeaderboardRank;
    friendsRank: LeaderboardRank;
  };
  savedCourses: BookmarkedCourse[];
  certificates: CertificateOverview;
  referral: ReferralPromo;
  communityTopics: CommunityTopic[];
  upcomingEvents: ScheduledEvent[];
  learningStats: LearningStatSummary;
}

