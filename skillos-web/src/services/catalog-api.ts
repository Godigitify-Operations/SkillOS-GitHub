import type { Http } from "@/api/core/http";
import { API_PATH } from "./apipath";
import type {
  CoursesCatalogResponse,
  InstitutionsCatalogResponse,
  OnboardingOptionsResponse,
  TechRolesCatalogResponse,
} from "./types/onboarding-types";

export function createCatalogApi(http: Http) {
  return {
    getInstitutions: (query?: string, limit = 30) => {
      const params = new URLSearchParams();
      if (query && query.trim()) params.set("q", query.trim());
      params.set("limit", String(limit));
      return http.get<InstitutionsCatalogResponse>(`${API_PATH.CATALOG.INSTITUTIONS}?${params.toString()}`);
    },

    getCourses: (stage?: string) => {
      const params = new URLSearchParams();
      if (stage && stage.trim()) params.set("stage", stage.trim());
      const queryStr = params.toString();
      const path = queryStr ? `${API_PATH.CATALOG.COURSES}?${queryStr}` : API_PATH.CATALOG.COURSES;
      return http.get<CoursesCatalogResponse>(path);
    },

    getTechRoles: () =>
      http.get<TechRolesCatalogResponse>(API_PATH.CATALOG.TECH_ROLES),

    getOnboardingOptions: () =>
      http.get<OnboardingOptionsResponse>(API_PATH.LEARNERS.ONBOARDING_OPTIONS),
  };
}

export type CatalogApi = ReturnType<typeof createCatalogApi>;
