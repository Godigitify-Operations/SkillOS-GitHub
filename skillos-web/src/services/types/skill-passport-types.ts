import type { SkillCategory } from "./enums";

export interface SkillPassportStatsDto {
  contestsCount: number;
  awardsCount: number;
  instituteRank: number | null;
  totalPoints: number;
}

export interface SkillPassportCertificationDto {
  id: string;
  title: string;
  issuer: string;
  description?: string | null;
  type?: string;
  category?: string;
  badgeKey: string;
  colorTheme: string;
  credentialId?: string | null;
  credentialUrl: string | null;
  earnedAt: string;
  isVerified: boolean;
}

export interface SkillPassportProficiencyDto {
  id: string;
  skill: string;
  percentage: number;
}

export interface SkillPassportSkillItemDto {
  id: string;
  category: string;
  name: string;
  iconKey: string | null;
  isVerified: boolean;
  source: string;
}

export interface SkillPassportSkillCategoryDto {
  category: string;
  skills: SkillPassportSkillItemDto[];
}

export interface SkillPassportPerformancePointDto {
  id: string;
  label: string;
  score: number;
  recordedAt: string;
}

export interface SkillPassportPerformanceDto {
  monthlyGrowthPercent: number;
  trendPoints: SkillPassportPerformancePointDto[];
}

export interface SkillPassportAchievementDto {
  id: string;
  title: string;
  description: string | null;
  category: string;
  achievedAt: string;
}

export interface SkillPassportResponse {
  id: string;
  publicHandle: string;
  fullName: string;
  educationSummary: string;
  titleBadge: string;
  isVerified: boolean;
  isPublic: boolean;
  shareUrl: string;
  stats: SkillPassportStatsDto;
  certifications: SkillPassportCertificationDto[];
  skillGraph: SkillPassportProficiencyDto[];
  skillCategories: SkillPassportSkillCategoryDto[];
  recentPerformance: SkillPassportPerformanceDto;
  achievements: SkillPassportAchievementDto[];
}

export interface SkillSuggestionDto {
  name: string;
  category: string;
  iconKey: string | null;
  isRecommended: boolean;
}

export interface AddPassportSkillRequest {
  category: SkillCategory;
  skillName: string;
}

export interface UpdatePassportSettingsRequest {
  publicHandle?: string | null;
  titleBadge?: string | null;
  isPublic?: boolean | null;
}
