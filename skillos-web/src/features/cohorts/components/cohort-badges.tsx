import {
  CohortDeliveryMode,
  CohortMemberStatus,
  CohortStatus,
  CohortType,
} from "@/services/cohorts-api";
import { DotPill, type StatusTone } from "@/components/shared/status-pill";

export function CohortTypeBadge({ type }: { type: CohortType }) {
  const isUniversity = type === CohortType.University;
  return (
    <DotPill
      tone={isUniversity ? "info" : "accent"}
      dot={false}
      label={isUniversity ? "University" : "Public"}
      className="font-semibold"
    />
  );
}

const COHORT_STATUS: Record<CohortStatus, { label: string; tone: StatusTone }> = {
  [CohortStatus.Draft]: { label: "Draft", tone: "neutral" },
  [CohortStatus.Open]: { label: "Open", tone: "positive" },
  [CohortStatus.InProgress]: { label: "In progress", tone: "info" },
  [CohortStatus.Completed]: { label: "Completed", tone: "positive" },
  [CohortStatus.Cancelled]: { label: "Cancelled", tone: "destructive" },
};

export function CohortStatusBadge({ status }: { status: CohortStatus }) {
  const { label, tone } = COHORT_STATUS[status] ?? COHORT_STATUS[CohortStatus.Draft];
  return <DotPill tone={tone} label={label} className="font-semibold" />;
}

const MEMBER_STATUS: Record<CohortMemberStatus, { label: string; tone: StatusTone }> = {
  [CohortMemberStatus.Active]: { label: "Active", tone: "positive" },
  [CohortMemberStatus.Completed]: { label: "Completed", tone: "positive" },
  [CohortMemberStatus.Withdrawn]: { label: "Withdrawn", tone: "warning" },
  [CohortMemberStatus.Transferred]: { label: "Transferred", tone: "neutral" },
};

export function MemberStatusBadge({ status }: { status: CohortMemberStatus }) {
  const { label, tone } = MEMBER_STATUS[status] ?? MEMBER_STATUS[CohortMemberStatus.Active];
  return <DotPill tone={tone} dot={false} label={label} className="font-semibold" />;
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
