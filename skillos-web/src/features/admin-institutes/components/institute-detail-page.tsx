"use client";

import type { ComponentType } from "react";
import { useMemo, useState } from "react";
import Link from "next/link";
import type { ColumnDef } from "@tanstack/react-table";
import {
  AlertTriangle,
  BookOpen,
  Building2,
  Calendar,
  Hash,
  Mail,
  MapPin,
  Pencil,
  RotateCw,
  ShieldCheck,
  Tag,
  Tags,
  UserPlus,
  Users,
  XCircle,
} from "lucide-react";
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
            {row.original.fullName.trim().toLowerCase() !== row.original.email.trim().toLowerCase() ? (
              <>
                <p className="truncate text-sm font-semibold">{row.original.fullName}</p>
                <p className="truncate text-xs text-muted-foreground">{row.original.email}</p>
              </>
            ) : (
              <p className="truncate text-sm font-semibold">{row.original.email}</p>
            )}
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
        if (!a.invitedAt) {
          return (
            <span className="text-sm text-muted-foreground">
              {a.userId ? "Direct access" : "—"}
            </span>
          );
        }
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
          <div className="flex items-center justify-end gap-2">
            {canEdit && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="h-8 rounded-full px-3 text-xs font-semibold"
                disabled={resend.isPending}
                onClick={() => onResend(a)}
              >
                <RotateCw aria-hidden="true" className="size-3.5" />
                Resend
              </Button>
            )}
            {canDelete && a.status === "Pending" && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="h-8 rounded-full px-3 text-xs font-semibold text-destructive hover:bg-destructive/10 hover:text-destructive"
                onClick={() => setRevokeTarget(a)}
              >
                <XCircle aria-hidden="true" className="size-3.5" />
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
  const pendingInvites = institute.admins.filter((a) => a.status === "Pending").length;
  const statCards = [
    { label: "Students", value: institute.studentsCount, icon: Users, circle: "bg-brand" },
    { label: "Programmes", value: institute.programmesCount, icon: BookOpen, circle: "bg-brand-accent" },
    { label: "Admins", value: institute.admins.length, icon: ShieldCheck, circle: "bg-status-success" },
    { label: "Pending invites", value: pendingInvites, icon: Mail, circle: "bg-status-warning" },
  ];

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

      <Card className="rounded-2xl p-5 shadow-xs sm:p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-4">
            <InstituteLogo name={institute.name} logoUrl={institute.logoUrl} className="size-16 rounded-2xl" />
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2.5">
                <h1 className="text-2xl font-extrabold tracking-tight sm:text-[28px]">{institute.name}</h1>
                {institute.code && (
                  <span className="rounded-md bg-brand-soft px-2 py-0.5 font-mono text-xs font-semibold text-brand">
                    {institute.code}
                  </span>
                )}
              </div>
              <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted-foreground">
                {location && (
                  <span className="inline-flex items-center gap-1.5">
                    <MapPin aria-hidden="true" className="size-3.5 shrink-0" />
                    {location}
                  </span>
                )}
                <span className="inline-flex items-center gap-1.5">
                  <Calendar aria-hidden="true" className="size-3.5 shrink-0" />
                  Added {formatDisplayDate(institute.createdAt)}
                </span>
              </div>
            </div>
          </div>
          <div className="flex flex-wrap gap-2.5">
            {canEdit && (
              <Button
                variant="outline"
                nativeButton={false}
                render={<Link href={adminEditInstitutePath(institute.id)} />}
                className="h-10 rounded-full px-5 text-[15px] font-semibold"
              >
                <Pencil aria-hidden="true" className="size-4" />
                Edit details
              </Button>
            )}
            {canAdd && (
              <Button
                type="button"
                onClick={() => setInviteOpen(true)}
                className="h-10 rounded-full px-5 text-[15px] font-semibold"
              >
                <UserPlus aria-hidden="true" className="size-4" />
                Invite admin
              </Button>
            )}
          </div>
        </div>
      </Card>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {statCards.map(({ label, value, icon: Icon, circle }) => (
          <div
            key={label}
            className="flex items-center gap-4 rounded-2xl border border-border bg-card px-5 py-4 shadow-xs"
          >
            <div className={`flex size-12 shrink-0 items-center justify-center rounded-full ${label === "Pending invites" ? "text-status-warning-foreground" : "text-white"} ${circle}`}>
              <Icon aria-hidden="true" className="size-5" />
            </div>
            <div className="min-w-0">
              <p className="text-2xl leading-none font-extrabold text-foreground tabular-nums">
                {value.toLocaleString()}
              </p>
              <p className="mt-1 text-sm font-medium text-muted-foreground">{label}</p>
            </div>
          </div>
        ))}
      </div>

      <Tabs defaultValue="admins">
        <TabsList variant="line" className="h-auto w-full justify-start gap-6 border-b border-border">
          <TabsTrigger
            value="admins"
            className="flex-none px-1 pb-3 text-sm font-semibold after:bg-brand data-active:text-brand"
          >
            Admins
            <span className="ml-1.5 rounded-full bg-brand-soft px-2 py-0.5 text-[11px] font-bold text-brand tabular-nums">
              {institute.admins.length}
            </span>
          </TabsTrigger>
          <TabsTrigger
            value="overview"
            className="flex-none px-1 pb-3 text-sm font-semibold after:bg-brand data-active:text-brand"
          >
            Overview
          </TabsTrigger>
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
          <Card className="rounded-2xl p-5 shadow-xs sm:p-6">
            <dl className="grid grid-cols-1 gap-4 text-sm sm:grid-cols-2">
              <Detail icon={Building2} label="Institute name" value={institute.name} />
              <Detail icon={Tag} label="Short name" value={institute.shortName} />
              <Detail icon={Hash} label="Institute code" value={institute.code} mono />
              <Detail icon={MapPin} label="Location" value={location} />
              <Detail icon={Tags} label="Also known as" value={institute.aliases} />
              <Detail icon={Calendar} label="Added" value={formatDisplayDate(institute.createdAt)} />
              <Detail icon={Users} label="Students" value={institute.studentsCount.toLocaleString()} />
              <Detail icon={BookOpen} label="Programmes" value={institute.programmesCount.toLocaleString()} />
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
        icon={<AlertTriangle className="h-6 w-6" />}
        title="Revoke invitation"
        description={
          revokeTarget ? (
            <>
              <strong className="font-semibold text-foreground">{revokeTarget.email}</strong>{" "}
              won&apos;t be able to use their invite link any more.
            </>
          ) : undefined
        }
        confirmText="Revoke"
        loading={revoke.isPending}
        closeOnConfirm={false}
        onConfirm={onRevoke}
      />
    </div>
  );
}

function Detail({
  icon: Icon,
  label,
  value,
  mono,
}: {
  icon: ComponentType<{ className?: string }>;
  label: string;
  value: string | null | undefined;
  mono?: boolean;
}) {
  return (
    <div className="flex items-center gap-3.5 rounded-xl border border-border/70 bg-muted/25 p-4">
      <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-brand-soft text-brand">
        <Icon aria-hidden="true" className="size-4" />
      </div>
      <div className="min-w-0">
        <dt className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">{label}</dt>
        <dd className={mono ? "mt-0.5 truncate font-mono font-semibold text-foreground" : "mt-0.5 truncate font-semibold text-foreground"}>
          {value || "—"}
        </dd>
      </div>
    </div>
  );
}
