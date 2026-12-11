import type { Http } from "@/api/core/http";
import { API_PATH } from "./apipath";

export interface InstitutionsResponseDto {
  query?: string;
  total: number;
  institutions: string[];
}

export interface StatesResponseDto {
  states: string[];
}

export interface CitiesResponseDto {
  cities: string[];
}

export function createInstitutionsApi(http: Http) {
  return {
    search: (query?: string, limit = 30) =>
      http.get<InstitutionsResponseDto>(API_PATH.INSTITUTIONS.LIST, {
        q: query?.trim() || undefined,
        limit,
      }),
    states: (query?: string, limit = 200, signal?: AbortSignal) =>
      http.get<StatesResponseDto>(
        API_PATH.INSTITUTIONS.STATES,
        {
          q: query?.trim() || undefined,
          limit,
        },
        signal,
      ),
    cities: (state?: string, query?: string, limit?: number, signal?: AbortSignal) =>
      http.get<CitiesResponseDto>(
        API_PATH.INSTITUTIONS.CITIES,
        {
          state: state?.trim() || undefined,
          q: query?.trim() || undefined,
          limit,
        },
        signal,
      ),
  };
}

export type InstitutionsApi = ReturnType<typeof createInstitutionsApi>;
