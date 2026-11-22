import type { Http } from "@/api/core/http";
import { API_PATH } from "./apipath";

export interface RoleCategoryDto {
  category: string;
  roles: string[];
}

export interface TechRolesResponseDto {
  roles: string[];
  categories: RoleCategoryDto[];
}

export function createTechRolesApi(http: Http) {
  return {
    getAll: () => http.get<TechRolesResponseDto>(API_PATH.TECH_ROLES.LIST),
  };
}

export type TechRolesApi = ReturnType<typeof createTechRolesApi>;
