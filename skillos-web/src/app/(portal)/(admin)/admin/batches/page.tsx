import { AccessGate } from "@/components/shared/access-gate";
import { AdminBatchesPage } from "@/features/admin-learners/components/admin-batches-page";
import { MenuType } from "@/services/types/enums";

export default function AdminBatchesRoutePage() {
  return (
    <AccessGate menu={MenuType.ManageLearners}>
      <AdminBatchesPage />
    </AccessGate>
  );
}
