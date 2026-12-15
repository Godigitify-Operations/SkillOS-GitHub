"use client";

import Link from "next/link";
import { CheckCircle2, Copy, Link2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { StatusPill } from "@/components/shared/status-pill";
import { formatDisplayDate } from "@/lib/date-format";
import { ADMIN_INSTITUTES_PATH, adminInstitutePath } from "@/lib/routes";
import type { InstituteAdminInviteResultDto } from "@/services/admin-institutes-api";
import { InstituteLogo } from "./institute-logo";

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  institute: { id: string; name: string; logoUrl: string | null };
  invitations: InstituteAdminInviteResultDto[];
  /** True right after creating the institute; false when inviting from its detail page. */
  justCreated: boolean;
}

/**
 * What happened, for each person invited: an activation link that is pending, or an existing account
 * that was added straight away. The link is shown so it can be shared by hand if the email is slow.
 */
export function InvitationSentModal({ open, onOpenChange, institute, invitations, justCreated }: Props) {
  const unsent = invitations.filter((i) => !i.emailSent).length;
  const title = justCreated
    ? invitations.length === 0 ? "Institute created" : unsent === 0 ? "Institute created, invite sent" : "Institute created"
    : invitations.some((i) => i.addedToExistingAccount) ? "Admin added" : unsent === 0 ? "Invitation sent" : "Invitation created";

  const copy = async (url: string) => {
    try {
      await navigator.clipboard.writeText(url);
      toast.success("Invite link copied");
    } catch {
      toast.error("Couldn't copy the link. Select it and copy it instead.");
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] w-full grid-cols-1 overflow-x-hidden overflow-y-auto rounded-3xl border border-border bg-card p-6 text-card-foreground shadow-2xl sm:max-w-[540px] sm:p-8">
        <div className="flex min-w-0 flex-col items-center gap-3 text-center">
          <div className="relative">
            <InstituteLogo name={institute.name} logoUrl={institute.logoUrl} className="size-16" />
            <CheckCircle2 aria-hidden="true" className="absolute -right-2 -bottom-2 size-7 rounded-full bg-card fill-emerald-500 text-white" />
          </div>
          <DialogTitle className="text-xl font-bold">{title}</DialogTitle>
          <DialogDescription>
            <strong className="text-foreground">{institute.name}</strong>
            {justCreated ? " is live." : "."}{" "}
            {invitations.length === 0
              ? "Invite an admin from its page whenever you're ready."
              : unsent === 0
                ? "Each person below has been emailed."
                : "Some emails could not be sent. Copy their link below or resend from the institute's page."}
          </DialogDescription>
        </div>

        {invitations.map((invite) => (
          <div key={invite.invitationId} className="flex min-w-0 flex-col gap-3 rounded-2xl border border-border bg-muted/20 p-4 text-sm">
            <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2">
              <dt className="text-muted-foreground">Sent to</dt>
              <dd className="min-w-0 truncate text-right font-medium">{invite.fullName} · {invite.email}</dd>
              <dt className="text-muted-foreground">Role</dt>
              <dd className="text-right font-medium">Institute Administrator</dd>
              <dt className="text-muted-foreground">Status</dt>
              <dd className="text-right">
                {invite.addedToExistingAccount
                  ? <StatusPill tone="positive" label="Added to existing account" />
                  : <StatusPill tone="warning" label={`Pending · expires ${formatDisplayDate(invite.expiresAt)}`} />}
              </dd>
              <dt className="text-muted-foreground">Email</dt>
              <dd className="text-right">
                {invite.emailSent
                  ? <StatusPill tone="positive" label="Sent" />
                  : <StatusPill tone="destructive" label="Not sent" />}
              </dd>
            </dl>
            {invite.activationUrl && (
              <div className="flex min-w-0 items-center gap-2 rounded-lg bg-muted px-3 py-2">
                <Link2 aria-hidden="true" className="size-4 shrink-0 text-muted-foreground" />
                <span className="min-w-0 flex-1 truncate font-mono text-xs">{invite.activationUrl}</span>
                <Button type="button" variant="outline" size="sm" className="shrink-0" onClick={() => copy(invite.activationUrl!)}>
                  <Copy aria-hidden="true" className="size-3.5" />
                  Copy link
                </Button>
              </div>
            )}
          </div>
        ))}

        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          {justCreated ? (
            <>
              <Button variant="outline" nativeButton={false} render={<Link href={ADMIN_INSTITUTES_PATH} />}>
                Back to institutes
              </Button>
              <Button nativeButton={false} render={<Link href={adminInstitutePath(institute.id)} />}>
                View institute
              </Button>
            </>
          ) : (
            <Button type="button" onClick={() => onOpenChange(false)}>Done</Button>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
