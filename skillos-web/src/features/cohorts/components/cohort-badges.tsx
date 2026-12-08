import {
  CohortDeliveryMode,
  CohortEnrollmentSource,
  CohortMemberStatus,
  CohortStatus,
  CohortType,
} from "@/services/cohorts-api";

export function CohortTypeBadge({ type }: { type: CohortType }) {
  const isUniversity = type === CohortType.University;
  return (
    <span
      className={
        isUniversity
          ? "inline-flex items-center rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-semibold text-indigo-700"
          : "inline-flex items-center rounded-full bg-violet-50 px-2.5 py-0.5 text-xs font-semibold text-violet-700"
      }
    >
      {isUniversity ? "University" : "Public"}
    </span>
  );
}

export function CohortStatusBadge({ status }: { status: CohortStatus }) {
  const config: Record<CohortStatus, { label: string; cls: string }> = {
    [CohortStatus.Draft]: { label: "Draft", cls: "bg-slate-100 text-slate-700" },
    [CohortStatus.Open]: { label: "Open", cls: "bg-emerald-50 text-emerald-700" },
    [CohortStatus.InProgress]: { label: "In progress", cls: "bg-blue-50 text-blue-700" },
    [CohortStatus.Completed]: { label: "Completed", cls: "bg-teal-50 text-teal-700" },
    [CohortStatus.Cancelled]: { label: "Cancelled", cls: "bg-rose-50 text-rose-700" },
  };
  const { label, cls } = config[status] ?? config[CohortStatus.Draft];
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold ${cls}`}>
      <span className="size-1.5 rounded-full bg-current" />
      {label}
    </span>
  );
}

export function MemberStatusBadge({ status }: { status: CohortMemberStatus }) {
  const config: Record<CohortMemberStatus, { label: string; cls: string }> = {
    [CohortMemberStatus.Active]: { label: "Active", cls: "bg-emerald-50 text-emerald-700" },
    [CohortMemberStatus.Completed]: { label: "Completed", cls: "bg-teal-50 text-teal-700" },
    [CohortMemberStatus.Withdrawn]: { label: "Withdrawn", cls: "bg-amber-50 text-amber-700" },
    [CohortMemberStatus.Transferred]: { label: "Transferred", cls: "bg-slate-100 text-slate-700" },
  };
  const { label, cls } = config[status] ?? config[CohortMemberStatus.Active];
  return (
    <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${cls}`}>
      {label}
    </span>
  );
}

export function enrollmentSourceLabel(source: CohortEnrollmentSource): string {
  switch (source) {
    case CohortEnrollmentSource.Payment:
      return "Payment";
    case CohortEnrollmentSource.AdminAdded:
      return "Added by admin";
    case CohortEnrollmentSource.BulkImport:
      return "Bulk import";
    case CohortEnrollmentSource.Invite:
      return "Invite";
    default:
      return "Added by admin";
  }
}

export function deliveryModeLabel(mode: CohortDeliveryMode): string {
  switch (mode) {
    case CohortDeliveryMode.Online:
      return "Online";
    case CohortDeliveryMode.Offline:
      return "Offline";
    case CohortDeliveryMode.Hybrid:
      return "Hybrid";
    default:
      return "Online";
  }
}
