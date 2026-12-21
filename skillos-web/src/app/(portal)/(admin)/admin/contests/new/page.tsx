import { Suspense } from "react";
import type { Metadata } from "next";
import { AccessGate } from "@/components/shared/access-gate";
import { CreateContestPage } from "@/features/institute-contests/components/create-contest-page";
import { MenuType, PermissionType } from "@/services/types/enums";

export const metadata: Metadata = {
  title: "Create Coding Contest",
  description: "Configure schedule, problem weights, runtime languages, and proctoring rules for a new global or institute contest.",
};

export default function Page() {
  return (
    <AccessGate menu={MenuType.InstituteContests} permission={PermissionType.Add}>
      <Suspense fallback={null}>
        <CreateContestPage />
      </Suspense>
    </AccessGate>
  );
}
