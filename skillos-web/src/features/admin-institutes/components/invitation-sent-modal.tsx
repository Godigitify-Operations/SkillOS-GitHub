"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { BadgeCheck, Check, Copy, Link2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { FluidArrowRight } from "@/components/ui/fluid-arrow";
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
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const copyTimeout = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => () => {
    if (copyTimeout.current) clearTimeout(copyTimeout.current);
  }, []);

  const unsent = invitations.filter((i) => !i.emailSent).length;
  const title = justCreated
    ? invitations.length === 0 ? "Institute created" : unsent === 0 ? "Institute created, invite sent" : "Institute created"
    : invitations.some((i) => i.addedToExistingAccount) ? "Admin added" : unsent === 0 ? "Invitation sent" : "Invitation created";

  const copy = async (id: string, url: string) => {
    try {
      await navigator.clipboard.writeText(url);
      setCopiedId(id);
      toast.success("Invite link copied");
      if (copyTimeout.current) clearTimeout(copyTimeout.current);
      copyTimeout.current = setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 2000);
    } catch {
      toast.error("Couldn't copy the link. Select it and copy it instead.");
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] w-full grid-cols-1 gap-5 overflow-x-hidden overflow-y-auto rounded-3xl border border-border bg-card p-6 text-card-foreground shadow-2xl sm:max-w-[540px] sm:p-8">
        <div className="flex min-w-0 flex-col items-center gap-4 text-center">
          <div className="relative mb-1">
            <InstituteLogo name={institute.name} logoUrl={institute.logoUrl} className="size-16 rounded-2xl shadow-xs" />
            <BadgeCheck
              aria-hidden="true"
              className="absolute -right-2 -top-2 size-7 fill-status-success text-white"
            />
          </div>
          <div className="space-y-1">
            <DialogTitle className="text-xl font-extrabold tracking-tight">{title}</DialogTitle>
            <DialogDescription className="text-sm">
              <strong className="font-semibold text-foreground">{institute.name}</strong>
              {justCreated ? " is live." : "."}{" "}
              {invitations.length === 0
                ? "Invite an admin from its page whenever you're ready."
                : unsent === 0
                  ? "Each person below has been emailed."
                  : "Some emails could not be sent. Copy their link below or resend from the institute's page."}
            </DialogDescription>
          </div>
        </div>

        {invitations.map((invite) => {
          const isCopied = copiedId === invite.invitationId;
          return (
            <div key={invite.invitationId} className="flex min-w-0 flex-col gap-3 rounded-2xl border border-border/80 bg-muted/25 p-4 text-sm">
              <dl className="divide-y divide-border/60">
                <div className="flex items-center justify-between gap-4 pb-2.5">
                  <dt className="shrink-0 text-muted-foreground">Sent to</dt>
                  <dd className="min-w-0 truncate text-right">
                    <span className="font-semibold text-foreground">{invite.fullName}</span>
                    <span className="text-muted-foreground"> · {invite.email}</span>
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-4 py-2.5">
                  <dt className="shrink-0 text-muted-foreground">Role</dt>
                  <dd className="text-right font-medium text-foreground">Institute Administrator</dd>
                </div>
                <div className="flex items-center justify-between gap-4 py-2.5">
                  <dt className="shrink-0 text-muted-foreground">Status</dt>
                  <dd className="text-right">
                    {invite.addedToExistingAccount
                      ? <StatusPill tone="positive" label="Added to existing account" />
                      : <StatusPill tone="warning" label={`Pending · expires ${formatDisplayDate(invite.expiresAt)}`} />}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-4 pt-2.5">
                  <dt className="shrink-0 text-muted-foreground">Email</dt>
                  <dd className="text-right">
                    {invite.emailSent
                      ? <StatusPill tone="positive" label="Sent" />
                      : <StatusPill tone="destructive" label="Not sent" />}
                  </dd>
                </div>
              </dl>
              {invite.activationUrl && (
                <div className="flex min-w-0 items-center gap-2 rounded-xl border border-border/80 bg-background px-3 py-2">
                  <Link2 aria-hidden="true" className="size-4 shrink-0 text-muted-foreground" />
                  <span className="min-w-0 flex-1 truncate font-mono text-xs text-muted-foreground">{invite.activationUrl}</span>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="h-7 shrink-0 rounded-full px-3 text-xs font-semibold"
                    onClick={() => copy(invite.invitationId, invite.activationUrl!)}
                  >
                    {isCopied ? (
                      <>
                        <Check aria-hidden="true" className="size-3.5 text-status-success" />
                        Copied
                      </>
                    ) : (
                      <>
                        <Copy aria-hidden="true" className="size-3.5" />
                        Copy link
                      </>
                    )}
                  </Button>
                </div>
              )}
            </div>
          );
        })}

        <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          {justCreated ? (
            <>
              <Button
                variant="outline"
                nativeButton={false}
                render={<Link href={ADMIN_INSTITUTES_PATH} />}
                className="h-10 rounded-full px-6 text-[15px] font-semibold"
              >
                Back to institutes
              </Button>
              <Button
                nativeButton={false}
                render={<Link href={adminInstitutePath(institute.id)} />}
                className="group h-10 rounded-full px-6 text-[15px] font-semibold"
              >
                View institute
                <FluidArrowRight size={18} className="transition-transform duration-200 group-hover:translate-x-1" />
              </Button>
            </>
          ) : (
            <Button type="button" className="h-10 rounded-full px-6 text-[15px] font-semibold" onClick={() => onOpenChange(false)}>
              Done
            </Button>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
