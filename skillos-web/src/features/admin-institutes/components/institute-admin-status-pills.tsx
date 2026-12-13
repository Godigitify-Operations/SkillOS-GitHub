import { StatusPill } from "@/components/shared/status-pill";
import { InviteStatusPill } from "@/components/shared/invite-status-pill";
import type { InstituteAdminStatus } from "@/services/admin-institutes-api";

/** The list's "Institute admin" cell: who runs the institute, in one pill. */
export function InstituteAdminSummaryPill({ activeAdmins, pendingInvites }: { activeAdmins: number; pendingInvites: number }) {
  if (activeAdmins > 0) return <StatusPill tone="positive" label={`Active · ${activeAdmins}`} />;
  if (pendingInvites > 0) return <StatusPill tone="warning" label="Invite pending" />;
  return <StatusPill tone="neutral" label="No admin yet" />;
}

/** One admin's state on the detail page. */
export function InstituteAdminStatusPill({ status }: { status: InstituteAdminStatus }) {
  if (status === "Active") return <StatusPill tone="positive" label="Active" />;
  if (status === "Inactive") return <StatusPill tone="neutral" label="Inactive" />;
  return <InviteStatusPill status={status === "Pending" ? "pending" : "expired"} />;
}
