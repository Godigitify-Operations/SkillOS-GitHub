import type { Metadata } from "next";
import { SkillPassportClient } from "@/features/skill-passport/components/skill-passport-client";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export const metadata: Metadata = {
  title: "Skill Passport",
  description:
    "View and share your verified Skill Passport, certifications, skill graph proficiency, technical skills, contest performance, and achievements.",
  robots: { index: false, follow: false },
};

export default function StudentSkillPassportPage() {
  return <SkillPassportClient />;
}
