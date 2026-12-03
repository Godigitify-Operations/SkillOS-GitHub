import type { Metadata } from "next";
import { CreateContestPage } from "@/features/institute-contests/components/create-contest-page";

export const metadata: Metadata = {
  title: "Create Coding Contest",
  description: "Configure schedule, problem weights, runtime languages, and proctoring rules for a new institute contest.",
};

export default function Page() {
  return <CreateContestPage />;
}
