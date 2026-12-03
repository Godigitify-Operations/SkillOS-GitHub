import type { Http } from "@/api/core/http";
import { API_PATH } from "./apipath";
import type {
  AddPassportSkillRequest,
  SkillPassportResponse,
  SkillPassportSkillItemDto,
  SkillSuggestionDto,
  UpdatePassportSettingsRequest,
} from "./types/skill-passport-types";

export function createSkillPassportApi(http: Http) {
  return {
    getMine: (signal?: AbortSignal) =>
      http.get<SkillPassportResponse>(API_PATH.SKILL_PASSPORTS.ME, undefined, signal),

    getPublicByHandle: (handle: string, signal?: AbortSignal) =>
      http.get<SkillPassportResponse>(
        API_PATH.SKILL_PASSPORTS.PUBLIC_BY_HANDLE.replace("{handle}", encodeURIComponent(handle)),
        undefined,
        signal,
      ),

    searchSkillSuggestions: (
      params: { q?: string; category?: number; limit?: number } = {},
      signal?: AbortSignal,
    ) =>
      http.get<SkillSuggestionDto[]>(
        API_PATH.SKILL_PASSPORTS.SKILL_SUGGESTIONS,
        {
          q: params.q?.trim() || undefined,
          category: params.category,
          limit: params.limit ?? 15,
        },
        signal,
      ),

    addSkill: (body: AddPassportSkillRequest) =>
      http.post<SkillPassportSkillItemDto, AddPassportSkillRequest>(
        API_PATH.SKILL_PASSPORTS.ME_SKILLS,
        body,
      ),

    syncSkills: (skills: string[]) =>
      http.post<SkillPassportResponse, { skills: string[] }>(
        API_PATH.SKILL_PASSPORTS.ME_SKILLS_SYNC,
        { skills },
      ),

    removeSkill: (skillId: string) =>
      http.del(API_PATH.SKILL_PASSPORTS.ME_SKILL_BY_ID, skillId),

    updateSettings: (body: UpdatePassportSettingsRequest) =>
      http.post<SkillPassportResponse, UpdatePassportSettingsRequest>(
        API_PATH.SKILL_PASSPORTS.ME_SETTINGS,
        body,
      ),
  };
}

export type SkillPassportApi = ReturnType<typeof createSkillPassportApi>;
