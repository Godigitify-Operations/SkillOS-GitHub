import type { Http } from "@/api/core/http";
import { API_PATH } from "./apipath";

export interface CareerRoadmapStageDto {
  id: string;
  order: number;
  name: string;
  description?: string | null;
  skillKeywords: string[];
  searchQuery?: string | null;
  ctaHref?: string | null;
  courseDetailId?: string | null;
}

export interface CareerRoadmapDto {
  id: string;
  techRoleId?: string | null;
  roleTitle: string;
  title: string;
  description?: string | null;
  isDefault: boolean;
  stages: CareerRoadmapStageDto[];
}

export function createCareerRoadmapsApi(http: Http) {
  return {
    getByRole: (role?: string, signal?: AbortSignal) =>
      http.get<CareerRoadmapDto>(
        API_PATH.CAREER_ROADMAPS.BY_ROLE,
        role?.trim() ? { role: role.trim() } : undefined,
        signal,
      ),
  };
}

export type CareerRoadmapsApi = ReturnType<typeof createCareerRoadmapsApi>;
