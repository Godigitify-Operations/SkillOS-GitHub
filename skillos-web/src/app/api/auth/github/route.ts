import { anonymousApi } from "@/api/server";
import { createOAuthRoute } from "@/lib/auth/oauth-route";
import { ErrorCode } from "@/services/errors";
import {
  GITHUB_DRAFT_STORAGE_KEY,
  GITHUB_RESULT_CHANNEL,
  GitHubAuthMode,
  type GitHubRegistrationDraft,
} from "@/services/github-api";

export const dynamic = "force-dynamic";

export const { POST, GET } = createOAuthRoute<GitHubRegistrationDraft, GitHubAuthMode>({
  providerName: "GitHub",
  cookieName: "skillos_oauth_github",
  resultChannel: GITHUB_RESULT_CHANNEL,
  messageSource: "skillos-github",
  draftStorageKey: GITHUB_DRAFT_STORAGE_KEY,
  api: anonymousApi.github,
  invalidStateCode: ErrorCode.GitHubInvalidState,
  exchangeFailedCode: ErrorCode.GitHubExchangeFailed,
});
