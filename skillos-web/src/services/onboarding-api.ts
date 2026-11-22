import type { Http } from "@/api/core/http";
import { API_PATH } from "./apipath";
import type {
  LearnerOnboardingResponse,
  OnboardingOptionsResponse,
  SaveLearnerOnboardingRequest,
} from "./types/onboarding-types";

export function createOnboardingApi(http: Http) {
  return {
    /** Anonymous — reach it through `publicApi.onboarding`, which exposes only this call. */
    getOptions: () =>
      http.get<OnboardingOptionsResponse>(API_PATH.ONBOARDING.OPTIONS),

    getProfile: () =>
      http.get<LearnerOnboardingResponse>(API_PATH.ONBOARDING.ME),

    saveProfile: (body: SaveLearnerOnboardingRequest) =>
      http.post<LearnerOnboardingResponse, SaveLearnerOnboardingRequest>(
        API_PATH.ONBOARDING.ME,
        body
      ),
  };
}

export type OnboardingApi = ReturnType<typeof createOnboardingApi>;
