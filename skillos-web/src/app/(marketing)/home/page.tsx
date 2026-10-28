import type { Metadata } from "next";
import { HomePage } from "@/features/home/components/home-page";

export const metadata: Metadata = {
  title: "Home | SkillOS",
  description:
    "Practise, complete labs, build projects and take on challenges in Techlearns SkillOS. Connect your learning to clear feedback and evidence you can carry into your Skill Passport.",
};

export default function HomePageRoute() {
  return <HomePage />;
}
