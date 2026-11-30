import { anonymousApi } from "@/api/server";
import { createOAuthRoute } from "@/lib/auth/oauth-route";
import { ErrorCode } from "@/services/errors";
import {
  GOOGLE_DRAFT_STORAGE_KEY,
  GOOGLE_RESULT_CHANNEL,
  GoogleAuthMode,
  type GoogleRegistrationDraft,
} from "@/services/google-api";

export const dynamic = "force-dynamic";

export const { POST, GET } = createOAuthRoute<GoogleRegistrationDraft, GoogleAuthMode>({
  providerName: "Google",
  cookieName: "skillos_oauth",
  resultChannel: GOOGLE_RESULT_CHANNEL,
  messageSource: "skillos-google",
  draftStorageKey: GOOGLE_DRAFT_STORAGE_KEY,
  api: anonymousApi.google,
  invalidStateCode: ErrorCode.GoogleInvalidState,
  exchangeFailedCode: ErrorCode.GoogleExchangeFailed,
});
