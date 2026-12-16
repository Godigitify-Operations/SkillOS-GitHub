"use client";

import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Info, Loader2, ShieldCheck, UserPlus } from "lucide-react";
import { toast } from "sonner";
import { applyApiFieldErrors } from "@/components/form/api-field-errors";
import { Field } from "@/components/form/field";
import { SelectField, TextField } from "@/components/form/text-field";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { FluidArrowRight } from "@/components/ui/fluid-arrow";
import { getErrorMessage } from "@/services/errors";
import type { InstituteAdminInviteResultDto } from "@/services/admin-institutes-api";
import { useInviteInstituteAdmin } from "../data/mutations";
import {
  blankToNull,
  EXPIRY_OPTIONS,
  inviteAdminSchema,
  toExpiryDays,
  type InviteAdminValues,
} from "../schemas/institute";

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  institute: { id: string; name: string };
  onInvited: (result: InstituteAdminInviteResultDto) => void;
}

const DEFAULTS: InviteAdminValues = { fullName: "", email: "", phone: "", personalNote: "", expiresInDays: "7" };

/** "Invite admin" on an institute's page — one person, scoped to this institute. */
export function InviteAdminModal({ open, onOpenChange, institute, onInvited }: Props) {
  const invite = useInviteInstituteAdmin(institute.id);
  const form = useForm<InviteAdminValues>({ resolver: zodResolver(inviteAdminSchema), defaultValues: DEFAULTS });

  const close = (next: boolean) => {
    if (!next) form.reset(DEFAULTS);
    onOpenChange(next);
  };

  const onSubmit = form.handleSubmit(async (values) => {
    try {
      const res = await invite.mutateAsync({
        fullName: values.fullName.trim(),
        email: values.email.trim(),
        phone: blankToNull(values.phone),
        personalNote: blankToNull(values.personalNote),
        expiresInDays: toExpiryDays(values.expiresInDays),
      });
      close(false);
      if (res.data) onInvited(res.data);
    } catch (err) {
      applyApiFieldErrors(err, form.setError, ["fullName", "email", "phone", "personalNote", "expiresInDays"]);
      toast.error(getErrorMessage(err, "Couldn't send the invitation."));
    }
  });

  return (
    <Dialog open={open} onOpenChange={close}>
      <DialogContent className="max-h-[92vh] gap-5 overflow-y-auto rounded-3xl p-6 sm:max-w-[560px] sm:p-7">
        <div className="flex items-center gap-3.5 pr-6">
          <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-brand-soft text-brand">
            <UserPlus aria-hidden="true" className="size-5" />
          </span>
          <div className="min-w-0">
            <DialogTitle className="text-lg font-bold leading-snug">Invite an institute admin</DialogTitle>
            <DialogDescription className="mt-0.5">
              For <strong className="text-foreground">{institute.name}</strong>. They&apos;ll manage this campus only.
            </DialogDescription>
          </div>
        </div>

        <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <TextField form={form} name="fullName" label="Full name" required autoComplete="name" />
            <TextField form={form} name="phone" label="Phone" optional type="tel" placeholder="+91 98xxx xxxxx" />
          </div>
          <TextField form={form} name="email" label="Work email" required type="email" autoComplete="email"
            description="The invitation goes here. Use the institute's domain where you can." />
          <Field label="Role" htmlFor="invite-role" description="Scoped to this institute only.">
            <p id="invite-role" className="flex h-8 items-center gap-2 rounded-md border border-border bg-muted/40 px-2.5 text-sm font-medium">
              <ShieldCheck aria-hidden="true" className="size-3.5 shrink-0 text-brand" />
              Institute Administrator
            </p>
          </Field>
          <TextField form={form} name="personalNote" label="Personal note" optional multiline rows={2}
            inputClassName="rounded-md" placeholder="Added to the invitation email" />
          <SelectField form={form} name="expiresInDays" label="Invite expires after" options={EXPIRY_OPTIONS}
            placeholder="Choose…" className="sm:max-w-[180px]" />

          <p className="flex items-center gap-2.5 rounded-xl border border-brand/15 bg-brand-soft/45 p-3 text-xs leading-relaxed text-foreground/80">
            <Info aria-hidden="true" className="size-4 shrink-0 text-brand" />
            If this email already has a SkillOS account, the institute is added to it. No second login is created.
          </p>

          <div className="flex flex-col-reverse gap-3 pt-1 sm:flex-row sm:justify-end">
            <Button
              type="button"
              variant="outline"
              onClick={() => close(false)}
              disabled={invite.isPending}
              className="h-10 rounded-full px-6 text-[15px] font-semibold"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={invite.isPending}
              className="group h-10 rounded-full px-6 text-[15px] font-semibold"
            >
              {invite.isPending && <Loader2 aria-hidden="true" className="size-4 animate-spin" />}
              Send invitation
              {!invite.isPending && (
                <FluidArrowRight size={18} className="transition-transform duration-200 group-hover:translate-x-1" />
              )}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
