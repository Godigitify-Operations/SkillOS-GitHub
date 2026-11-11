import type { Metadata } from "next";
import { CodeStudioPage } from "@/features/code-studio/components/code-studio-page";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Code Studio | SkillOS",
  description: "Manage assignments, track performance, and solve coding problems on Techlearns Code Studio.",
  robots: { index: false, follow: false },
};

export default function CodeStudioRoute() {
  return <CodeStudioPage />;
}
