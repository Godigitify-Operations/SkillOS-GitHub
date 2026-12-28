import { safeSessionStorage } from "@/lib/safe-storage";
import {
  GITHUB_DRAFT_STORAGE_KEY,
  type GitHubRegistrationDraft,
} from "@/services/github-api";
import {
  GOOGLE_DRAFT_STORAGE_KEY,
  type GoogleRegistrationDraft,
} from "@/services/google-api";

export type SocialDraftSource = "google" | "github";
export type SocialRegistrationDraft = GoogleRegistrationDraft | GitHubRegistrationDraft;

export function consumeSocialRegistrationDraft(): {
  draft: SocialRegistrationDraft;
  source: SocialDraftSource;
} | null {
  const githubRaw = safeSessionStorage.getItem(GITHUB_DRAFT_STORAGE_KEY);
  const googleRaw = safeSessionStorage.getItem(GOOGLE_DRAFT_STORAGE_KEY);
  safeSessionStorage.removeItem(GOOGLE_DRAFT_STORAGE_KEY);
  safeSessionStorage.removeItem(GITHUB_DRAFT_STORAGE_KEY);

  const raw = githubRaw ?? googleRaw;
  const source: SocialDraftSource = githubRaw ? "github" : "google";
  if (!raw) return null;

  try {
    const draft = JSON.parse(raw) as SocialRegistrationDraft;
    if (draft?.email && draft.emailVerificationToken) {
      return { draft, source };
    }
  } catch {
    // Malformed draft payload — ignore and let the form start fresh.
  }

  return null;
}
