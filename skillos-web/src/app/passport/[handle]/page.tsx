import type { Metadata } from "next";
import { anonymousApi } from "@/api/server";
import { ApiError } from "@/services/errors";
import type { SkillPassportResponse } from "@/services/types/skill-passport-types";
import { PublicSkillPassportView } from "@/features/skill-passport/components/public-skill-passport-view";

export const dynamic = "force-dynamic";
export const revalidate = 0;

interface PublicPassportPageProps {
  params: Promise<{ handle: string }>;
}

function safeDecodeHandle(raw: string): string {
  try {
    return decodeURIComponent(raw).trim();
  } catch {
    return raw.trim();
  }
}

export async function generateMetadata({ params }: PublicPassportPageProps): Promise<Metadata> {
  const { handle } = await params;
  return {
    title: `${safeDecodeHandle(handle)} — Skill Passport`,
    description: "Verified Techlearns Skill Passport™ profile, certifications, skills, and performance.",
  };
}

export default async function PublicSkillPassportPage({ params }: PublicPassportPageProps) {
  const { handle: rawHandle } = await params;
  const handle = safeDecodeHandle(rawHandle);

  let status: "ok" | "private" | "not_found" | "error" = "error";
  let passport: SkillPassportResponse | null = null;

  try {
    const response = await anonymousApi.skillPassports.getPublicByHandle(handle);
    if (response.data) {
      passport = response.data;
      status = "ok";
    } else {
      status = "not_found";
    }
  } catch (error) {
    if (error instanceof ApiError) {
      if (error.isForbidden) {
        status = "private";
      } else if (error.isNotFound) {
        status = "not_found";
      }
    }
  }

  return <PublicSkillPassportView handle={handle} status={status} passport={passport} />;
}
