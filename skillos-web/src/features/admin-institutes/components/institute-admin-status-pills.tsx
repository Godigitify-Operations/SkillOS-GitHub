import { StatusPill } from "@/components/shared/status-pill";
import { InviteStatusPill } from "@/components/shared/invite-status-pill";
import type { InstituteAdminStatus } from "@/services/admin-institutes-api";

/** The list's "Institute admin" cell: who runs the institute, and any pending invites. */
export function InstituteAdminSummaryPill({ activeAdmins, pendingInvites }: { activeAdmins: number; pendingInvites: number }) {
  if (activeAdmins > 0 && pendingInvites > 0) {
    return (
      <div className="flex flex-wrap items-center gap-1.5">
        <StatusPill tone="positive" label={`Active · ${activeAdmins}`} />
        <StatusPill tone="warning" label={`${pendingInvites} pending`} />
      </div>
    );
  }
  if (activeAdmins > 0) return <StatusPill tone="positive" label={`Active · ${activeAdmins}`} />;
  if (pendingInvites > 0) {
    return (
      <StatusPill
        tone="warning"
        label={pendingInvites === 1 ? "Invite pending" : `${pendingInvites} invites pending`}
      />
    );
  }
  return <StatusPill tone="neutral" label="No admin yet" />;
}

/** One admin's state on the detail page. */
export function InstituteAdminStatusPill({ status }: { status: InstituteAdminStatus }) {
  if (status === "Active") return <StatusPill tone="positive" label="Active" />;
  if (status === "Inactive") return <StatusPill tone="neutral" label="Inactive" />;
  return <InviteStatusPill status={status === "Pending" ? "pending" : "expired"} />;
}
