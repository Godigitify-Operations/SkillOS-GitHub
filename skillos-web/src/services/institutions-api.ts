import type { Http } from "@/api/core/http";
import { API_PATH } from "./apipath";

export interface InstitutionsResponseDto {
  query?: string;
  total: number;
  institutions: string[];
}

export function createInstitutionsApi(http: Http) {
  return {
    search: (query?: string, limit = 30) =>
      http.get<InstitutionsResponseDto>(API_PATH.INSTITUTIONS.LIST, {
        q: query?.trim() || undefined,
        limit,
      }),
  };
}

export type InstitutionsApi = ReturnType<typeof createInstitutionsApi>;
