import type { Http } from "@/api/core/http";
import { API_PATH } from "./apipath";
import type { LoginResponse } from "./types/auth-types";

export const GitHubAuthMode = {
  SignIn: 1,
  Register: 2,
} as const;
export type GitHubAuthMode = (typeof GitHubAuthMode)[keyof typeof GitHubAuthMode];

export const GitHubAuthOutcome = {
  SignedIn: 1,
  RegistrationRequired: 2,
} as const;
export type GitHubAuthOutcome = (typeof GitHubAuthOutcome)[keyof typeof GitHubAuthOutcome];

export interface GitHubAuthUrlResponse {
  authorizationUrl: string;
  state: string;
}

export const GITHUB_DRAFT_STORAGE_KEY = "skillos.github.draft";

export const GITHUB_RESULT_CHANNEL = "skillos-github";

export interface GitHubRegistrationDraft {
  email: string;
  fullName: string;
  emailVerificationToken: string;
  expiresAt: string;
}

export interface GitHubAuthResultResponse {
  outcome: GitHubAuthOutcome;
  session?: LoginResponse;
  registration?: GitHubRegistrationDraft;
}

export function createGitHubApi(http: Http) {
  return {
    url: (body: { mode: GitHubAuthMode }) =>
      http.post<GitHubAuthUrlResponse, { mode: GitHubAuthMode }>(API_PATH.GITHUB.URL, body),

    complete: (body: { code: string; state: string }) =>
      http.post<GitHubAuthResultResponse, { code: string; state: string }>(API_PATH.GITHUB.CALLBACK, body),
  };
}

export type GitHubApi = ReturnType<typeof createGitHubApi>;
