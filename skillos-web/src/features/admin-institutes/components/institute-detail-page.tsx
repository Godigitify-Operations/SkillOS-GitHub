"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import type { ColumnDef } from "@tanstack/react-table";
import { Pencil, UserPlus } from "lucide-react";
import { toast } from "sonner";
import { InitialsAvatar } from "@/components/shared/initials-avatar";
import { QueryErrorState } from "@/components/shared/query-error-state";
import { SkeletonScreen } from "@/components/shared/skeleton-screen";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { DataTable } from "@/components/ui/data-table";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useSession } from "@/lib/auth/use-session";
import { formatDisplayDate } from "@/lib/date-format";
import { ADMIN_INSTITUTES_PATH, adminEditInstitutePath } from "@/lib/routes";
import { getErrorMessage } from "@/services/errors";
import type { InstituteAdminDto, InstituteAdminInviteResultDto } from "@/services/admin-institutes-api";
import { MenuType, PermissionType } from "@/services/types/enums";
import { useResendInstituteAdminInvitation, useRevokeInstituteAdminInvitation } from "../data/mutations";
import { useAdminInstitute } from "../data/queries";
import { InstituteAdminStatusPill } from "./institute-admin-status-pills";
import { InstituteLogo } from "./institute-logo";
import { InvitationSentModal } from "./invitation-sent-modal";
import { InviteAdminModal } from "./invite-admin-modal";

/** `/admin/institutes/[id]` — one institute and the people who run it. */
export function InstituteDetailPage({ id }: { id: string }) {
  const { can } = useSession();
  const canAdd = can(MenuType.ManageInstitutes, PermissionType.Add);
  const canEdit = can(MenuType.ManageInstitutes, PermissionType.Edit);
  const canDelete = can(MenuType.ManageInstitutes, PermissionType.Delete);

  const { data: institute, isLoading, isError, error, refetch, isRefetching } = useAdminInstitute(id);
  const resend = useResendInstituteAdminInvitation(id);
  const revoke = useRevokeInstituteAdminInvitation(id);

  const [inviteOpen, setInviteOpen] = useState(false);
  const [sent, setSent] = useState<InstituteAdminInviteResultDto | null>(null);
  const [revokeTarget, setRevokeTarget] = useState<InstituteAdminDto | null>(null);

  const onResend = async (admin: InstituteAdminDto) => {
    try {
      const res = await resend.mutateAsync(admin.invitationId!);
      if (res.data?.emailSent === false) {
        toast.warning(`A new link was issued for ${admin.email}, but the email could not be sent. Copy the link instead.`);
      } else {
        toast.success(`Invitation resent to ${admin.email}`);
      }
      if (res.data) setSent(res.data);
    } catch (err) {
      toast.error(getErrorMessage(err, "Couldn't resend the invitation."));
    }
  };

  const onRevoke = async () => {
    if (!revokeTarget?.invitationId) return;
    try {
      await revoke.mutateAsync(revokeTarget.invitationId);
      toast.success(`Invitation for ${revokeTarget.email} revoked`);
      setRevokeTarget(null);
    } catch (err) {
      toast.error(getErrorMessage(err, "Couldn't revoke the invitation."));
    }
  };

  const columns = useMemo<ColumnDef<InstituteAdminDto>[]>(() => [
    {
      id: "admin",
      header: "Admin",
      cell: ({ row }) => (
        <div className="flex min-w-[220px] items-center gap-3">
          <InitialsAvatar name={row.original.fullName} className="size-9" />
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold">{row.original.fullName}</p>
            <p className="truncate text-xs text-muted-foreground">{row.original.email}</p>
          </div>
        </div>
      ),
    },
    { id: "role", header: "Role", cell: ({ row }) => <span className="text-sm">{row.original.role}</span> },
    { id: "status", header: "Status", cell: ({ row }) => <InstituteAdminStatusPill status={row.original.status} /> },
    {
      id: "invited",
      header: "Invited",
      cell: ({ row }) => {
        const a = row.original;
        if (!a.invitedAt) return <span className="text-sm text-muted-foreground">—</span>;
        const tail = a.acceptedAt
          ? ` · joined ${formatDisplayDate(a.acceptedAt)}`
          : a.expiresAt ? ` · ${a.status === "Expired" ? "expired" : "expires"} ${formatDisplayDate(a.expiresAt)}` : "";
        return <span className="text-sm">{formatDisplayDate(a.invitedAt)}{tail}</span>;
      },
    },
    {
      id: "actions",
      header: () => <span className="sr-only">Actions</span>,
      cell: ({ row }) => {
        const a = row.original;
        if (!a.invitationId) return null;
        return (
          <div className="flex items-center justify-end gap-1">
            {canEdit && (
              <Button type="button" variant="ghost" size="sm" disabled={resend.isPending} onClick={() => onResend(a)}>
                Resend
              </Button>
            )}
            {canDelete && a.status === "Pending" && (
              <Button type="button" variant="ghost" size="sm" className="text-destructive hover:text-destructive"
                onClick={() => setRevokeTarget(a)}>
                Revoke
              </Button>
            )}
          </div>
        );
      },
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
  ], [canEdit, canDelete, resend.isPending]);

  if (isLoading) {
    return (
      <SkeletonScreen label="Loading institute" className="flex flex-col gap-5 pt-2">
        <Skeleton className="h-16 w-96 rounded-xl" />
        <Skeleton className="h-80 rounded-2xl" />
      </SkeletonScreen>
    );
  }

  if (isError || !institute) {
    return <QueryErrorState what="this institute" description={getErrorMessage(error, "")} onRetry={() => refetch()}
      isRetrying={isRefetching} />;
  }

  const location = [institute.city, institute.state, institute.country].filter(Boolean).join(", ");

  return (
    <div className="flex flex-col gap-6 pt-2">
      <Breadcrumb>
        <BreadcrumbList>
          <BreadcrumbItem>
            <BreadcrumbLink render={<Link href={ADMIN_INSTITUTES_PATH} />}>Institutes</BreadcrumbLink>
          </BreadcrumbItem>
          <BreadcrumbSeparator />
          <BreadcrumbItem><BreadcrumbPage>{institute.name}</BreadcrumbPage></BreadcrumbItem>
        </BreadcrumbList>
      </Breadcrumb>

      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-4">
          <InstituteLogo name={institute.name} logoUrl={institute.logoUrl} className="size-16" />
          <div>
            <h1 className="text-2xl font-bold tracking-tight sm:text-[28px]">{institute.name}</h1>
            <div className="mt-1 flex flex-wrap gap-x-3 gap-y-1 text-sm text-muted-foreground">
              {institute.code && <span className="font-mono">{institute.code}</span>}
              <span>{location}</span>
              <span>Added {formatDisplayDate(institute.createdAt)}</span>
            </div>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          {canEdit && (
            <Button variant="outline" nativeButton={false} render={<Link href={adminEditInstitutePath(institute.id)} />}>
              <Pencil aria-hidden="true" className="size-4" />
              Edit details
            </Button>
          )}
          {canAdd && (
            <Button type="button" onClick={() => setInviteOpen(true)}>
              <UserPlus aria-hidden="true" className="size-4" />
              Invite admin
            </Button>
          )}
        </div>
      </div>

      <Tabs defaultValue="admins">
        <TabsList>
          <TabsTrigger value="admins">Admins</TabsTrigger>
          <TabsTrigger value="overview">Overview</TabsTrigger>
        </TabsList>

        <TabsContent value="admins" className="mt-4">
          <DataTable
            columns={columns}
            data={institute.admins}
            showToolbar={false}
            showPagination={false}
            emptyStateEntityName="admins"
            emptyStateHeading="No admin yet"
            emptyStateDescription="Invite the person who will run this institute on SkillOS."
            emptyStateActionLabel={canAdd ? "Invite admin" : undefined}
            onEmptyStateAction={canAdd ? () => setInviteOpen(true) : undefined}
            className="rounded-2xl shadow-2xs"
          />
        </TabsContent>

        <TabsContent value="overview" className="mt-4">
          <Card className="rounded-2xl p-5 sm:p-6">
            <dl className="grid grid-cols-1 gap-x-8 gap-y-4 text-sm sm:grid-cols-2">
              <Detail label="Institute name" value={institute.name} />
              <Detail label="Short name" value={institute.shortName} />
              <Detail label="Institute code" value={institute.code} mono />
              <Detail label="Location" value={location} />
              <Detail label="Also known as" value={institute.aliases} />
              <Detail label="Added" value={formatDisplayDate(institute.createdAt)} />
              <Detail label="Students" value={institute.studentsCount.toLocaleString()} />
              <Detail label="Programmes" value={institute.programmesCount.toLocaleString()} />
            </dl>
          </Card>
        </TabsContent>
      </Tabs>

      <InviteAdminModal open={inviteOpen} onOpenChange={setInviteOpen} institute={institute} onInvited={setSent} />

      {sent && (
        <InvitationSentModal open onOpenChange={(open) => { if (!open) setSent(null); }}
          institute={institute} invitations={[sent]} justCreated={false} />
      )}

      <ConfirmDialog
        open={Boolean(revokeTarget)}
        onOpenChange={(open) => { if (!open) setRevokeTarget(null); }}
        variant="danger"
        title="Revoke invitation"
        description={revokeTarget ? `${revokeTarget.email} won't be able to use their invite link any more.` : undefined}
        confirmText="Revoke"
        loading={revoke.isPending}
        closeOnConfirm={false}
        onConfirm={onRevoke}
      />
    </div>
  );
}

function Detail({ label, value, mono }: { label: string; value: string | null | undefined; mono?: boolean }) {
  return (
    <div>
      <dt className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">{label}</dt>
      <dd className={mono ? "mt-1 font-mono" : "mt-1"}>{value || "—"}</dd>
    </div>
  );
}
