import type { Http } from "@/api/core/http";
import { API_PATH } from "./apipath";
import type {
  LearnerOnboardingResponse,
  SaveLearnerOnboardingRequest,
} from "./types/onboarding-types";

export function createOnboardingApi(http: Http) {
  return {
    getProfile: () =>
      http.get<LearnerOnboardingResponse>(API_PATH.LEARNERS.ONBOARDING),

    saveProfile: (body: SaveLearnerOnboardingRequest) =>
      http.post<LearnerOnboardingResponse, SaveLearnerOnboardingRequest>(
        API_PATH.LEARNERS.ONBOARDING,
        body
      ),
  };
}

export type OnboardingApi = ReturnType<typeof createOnboardingApi>;
