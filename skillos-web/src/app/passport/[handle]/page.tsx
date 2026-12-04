import { cache } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { anonymousApi } from "@/api/server";
import { ApiError } from "@/services/errors";
import type { SkillPassportResponse } from "@/services/types/skill-passport-types";
import { PublicSkillPassportView } from "@/features/skill-passport/components/public-skill-passport-view";

export const dynamic = "force-dynamic";
export const revalidate = 0;

interface PublicPassportPageProps {
  params: Promise<{ handle: string }>;
}

const VALID_HANDLE_REGEX = /^[a-z0-9]+(?:-[a-z0-9]+)*$/i;

function safeDecodeHandle(raw: string): string {
  try {
    return decodeURIComponent(raw).trim();
  } catch {
    return raw.trim();
  }
}

function isValidPassportHandle(handle: string): boolean {
  return (
    handle.length > 0 &&
    handle.length <= 80 &&
    VALID_HANDLE_REGEX.test(handle)
  );
}

type PassportLoadResult =
  | { status: "ok"; passport: SkillPassportResponse }
  | { status: "not_found" | "error"; passport: null };

const loadPublicPassport = cache(async (handle: string): Promise<PassportLoadResult> => {
  if (!isValidPassportHandle(handle)) {
    return { status: "not_found", passport: null };
  }

  try {
    const response = await anonymousApi.skillPassports.getPublicByHandle(handle);
    if (response.data) {
      return { status: "ok", passport: response.data };
    }
    return { status: "not_found", passport: null };
  } catch (error) {
    // Private and missing passports deliberately both return 404 from the API so handle existence isn't leaked.
    if (error instanceof ApiError && (error.isNotFound || error.status === 400)) {
      return { status: "not_found", passport: null };
    }
    return { status: "error", passport: null };
  }
});

export async function generateMetadata({ params }: PublicPassportPageProps): Promise<Metadata> {
  const { handle: rawHandle } = await params;
  const handle = safeDecodeHandle(rawHandle);
  const result = await loadPublicPassport(handle);

  if (result.status === "ok") {
    const label = result.passport.isVerified
      ? "Verified Techlearns Skill Passport™"
      : "Techlearns Skill Passport™";
    return {
      title: `${result.passport.fullName} — Skill Passport`,
      description: `${result.passport.fullName} (${result.passport.titleBadge}) — ${label}.`,
    };
  }

  return {
    title: "Skill Passport",
    description: "Techlearns Skill Passport™ profile, certifications, skills, and performance.",
    robots: { index: false, follow: false },
  };
}

export default async function PublicSkillPassportPage({ params }: PublicPassportPageProps) {
  const { handle: rawHandle } = await params;
  const handle = safeDecodeHandle(rawHandle);
  const result = await loadPublicPassport(handle);

  if (result.status === "not_found") {
    notFound();
  }

  return <PublicSkillPassportView status={result.status} passport={result.passport} />;
}
