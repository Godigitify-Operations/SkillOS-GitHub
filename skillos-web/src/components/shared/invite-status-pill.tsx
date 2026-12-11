import { Ban, CheckCircle2, Clock, XCircle, type LucideIcon } from "lucide-react";
import { DotPill, type StatusTone } from "./status-pill";

const INVITE_STATUS: Record<string, { tone: StatusTone; label: string; icon: LucideIcon }> = {
  enrolled: { tone: "positive", label: "Enrolled", icon: CheckCircle2 },
  assigned: { tone: "positive", label: "Assigned", icon: CheckCircle2 },
  invited: { tone: "warning", label: "Invited", icon: Clock },
  pending: { tone: "warning", label: "Pending", icon: Clock },
  expired: { tone: "destructive", label: "Expired", icon: XCircle },
  revoked: { tone: "neutral", label: "Revoked", icon: Ban },
};

/**
 * The state of an invitation-backed membership — a student enrolled in a batch, a mentor assigned
 * to one. The API sends these as free strings; anything unrecognised is shown as-is in neutral.
 */
export function InviteStatusPill({ status }: { status: string }) {
  const known = INVITE_STATUS[status.toLowerCase()];
  if (!known) return <DotPill tone="neutral" dot={false} label={status} className="font-semibold" />;
  return <DotPill tone={known.tone} icon={known.icon} label={known.label} className="gap-1 font-semibold" />;
}
