"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ArrowLeft,
  BookOpen,
  Calendar,
  ExternalLink,
  Layers,
  Mail,
  Pencil,
  ShieldCheck,
  Ticket,
  Trash2,
  UserCheck,
  UserPlus,
  Users,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  ADMIN_BATCHES_PATH,
  ADMIN_COURSES_PATH,
  INSTITUTE_COURSES_PATH,
  INSTITUTE_STUDENTS_PATH,
} from "@/lib/routes";
import { useSession } from "@/lib/auth/use-session";
import { MenuType, PermissionType } from "@/services/types/enums";
import {
  CohortStatus,
  CohortType,
  type CohortMemberDto,
} from "@/services/cohorts-api";
import { useCohortDetail, useCohortMembers, useCohortMentors, useCohorts } from "../data/queries";
import {
  useExportCohortMembersMutation,
  useRemoveCohortMentorMutation,
  useTransferCohortMemberMutation,
  useWithdrawCohortMemberMutation,
} from "../data/mutations";
import {
  CohortStatusBadge,
  CohortTypeBadge,
  deliveryModeLabel,
} from "./cohort-badges";
import { CohortFormModal } from "./cohort-form-modal";
import { AddCohortStudentsModal } from "./add-cohort-students-modal";
import { InviteMentorsModal } from "./invite-mentors-modal";
import { CohortStudentsDataTable } from "./cohort-students-data-table";
import { formatDisplayDate } from "@/lib/date-format";

type DetailTab = "students" | "courses" | "mentors";

export function CohortDetailPage({ cohortId }: { cohortId: string }) {
  const pathname = usePathname();
  const isAdminBatches = pathname.startsWith(ADMIN_BATCHES_PATH);
  const backPath = isAdminBatches ? ADMIN_BATCHES_PATH : INSTITUTE_STUDENTS_PATH;
  const coursesBasePath = isAdminBatches ? ADMIN_COURSES_PATH : INSTITUTE_COURSES_PATH;
  const { can } = useSession();
  const canAddMembers =
    can(MenuType.InstituteStudents, PermissionType.Add) ||
    can(MenuType.ManageLearners, PermissionType.Add);
  const canEditCohort =
    can(MenuType.InstituteStudents, PermissionType.Edit) ||
    can(MenuType.ManageLearners, PermissionType.Edit);

  const [tab, setTab] = useState<DetailTab>("students");
  const [isAddStudentOpen, setIsAddStudentOpen] = useState(false);
  const [isInviteMentorOpen, setIsInviteMentorOpen] = useState(false);
  const [removeMentorTarget, setRemoveMentorTarget] = useState<{
    id: string;
    label: string;
    isInvitation: boolean;
  } | null>(null);
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [withdrawTarget, setWithdrawTarget] = useState<CohortMemberDto | null>(null);
  const [withdrawReason, setWithdrawReason] = useState("");
  const [transferTarget, setTransferTarget] = useState<CohortMemberDto | null>(null);
  const [targetCohortId, setTargetCohortId] = useState("");
  const [transferReason, setTransferReason] = useState("");
  const [transferCohortSearch, setTransferCohortSearch] = useState("");
  const [debouncedTransferSearch, setDebouncedTransferSearch] = useState("");

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedTransferSearch(transferCohortSearch.trim());
    }, 250);
    return () => clearTimeout(timer);
  }, [transferCohortSearch]);

  const { data: cohort, isLoading, isError, refetch } = useCohortDetail(cohortId);
  const { data: members = [], isLoading: isMembersLoading } = useCohortMembers(cohortId);
  const { data: mentorsData, isLoading: isMentorsLoading } = useCohortMentors(cohortId);
  const { data: allCohortsData } = useCohorts({
    search: debouncedTransferSearch || undefined,
    pageSize: 20,
  });

  const withdrawMutation = useWithdrawCohortMemberMutation(cohortId);
  const transferMutation = useTransferCohortMemberMutation(cohortId);
  const exportMutation = useExportCohortMembersMutation(cohortId);
  const removeMentorMutation = useRemoveCohortMentorMutation(cohortId);

  const assignedMentors = mentorsData?.mentors ?? [];
  const pendingMentorInvites = mentorsData?.invitations ?? [];
  const existingMentorEmails = [
    ...assignedMentors.map((m) => m.email ?? "").filter(Boolean),
    ...pendingMentorInvites.map((i) => i.email),
  ];

  const otherCohorts = (allCohortsData?.items ?? []).filter(
    (c) => c.id !== cohortId && c.status !== CohortStatus.Cancelled,
  );

  const handleExportCsv = async () => {
    try {
      const blob = await exportMutation.mutateAsync();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${cohort?.code ?? "cohort"}-members.csv`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } catch {
      toast.error("Failed to export cohort members.");
    }
  };

  const handleWithdrawSubmit = async () => {
    if (!withdrawTarget) return;
    try {
      await withdrawMutation.mutateAsync({ memberId: withdrawTarget.id, reason: withdrawReason.trim() || undefined });
      toast.success(`${withdrawTarget.fullName} has been withdrawn.`);
      setWithdrawTarget(null);
      setWithdrawReason("");
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Failed to withdraw student.");
    }
  };

  const handleTransferSubmit = async () => {
    if (!transferTarget || !targetCohortId) return;
    try {
      await transferMutation.mutateAsync({
        memberId: transferTarget.id,
        targetCohortId,
        reason: transferReason.trim() || undefined,
      });
      toast.success(`${transferTarget.fullName} has been transferred.`);
      setTransferTarget(null);
      setTargetCohortId("");
      setTransferReason("");
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Failed to transfer student.");
    }
  };

  if (isLoading) {
    return (
      <div className="flex flex-col gap-5 pt-2">
        <Skeleton className="h-5 w-40 rounded-md" />
        <div className="flex flex-col gap-2">
          <Skeleton className="h-8 w-72 rounded-lg" />
          <Skeleton className="h-4 w-96 rounded-md" />
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Skeleton className="h-32 w-full rounded-[18px]" />
          <Skeleton className="h-32 w-full rounded-[18px]" />
          <Skeleton className="h-32 w-full rounded-[18px]" />
          <Skeleton className="h-32 w-full rounded-[18px]" />
        </div>
        <Skeleton className="h-96 w-full rounded-[18px]" />
      </div>
    );
  }

  if (isError) {
    return (
      <div className="flex flex-col items-center justify-center gap-3 rounded-[18px] border border-border bg-card p-10 text-center shadow-[0px_4px_16px_0px_rgba(79,47,224,0.06)]">
        <p className="text-sm font-medium text-foreground">Failed to load cohort details.</p>
        <Button type="button" variant="outline" size="sm" onClick={() => refetch()}>
          Retry
        </Button>
      </div>
    );
  }

  if (!cohort) {
    return (
      <div className="flex flex-col items-center justify-center gap-3 rounded-[18px] border border-border bg-card p-10 text-center shadow-[0px_4px_16px_0px_rgba(79,47,224,0.06)]">
        <p className="text-sm font-medium text-muted-foreground">Cohort not found.</p>
        <Link
          href={backPath}
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand hover:underline"
        >
          <ArrowLeft className="size-4" />
          Back to {isAdminBatches ? "Batches" : "Student Batches"}
        </Link>
      </div>
    );
  }

  const isCancelled = cohort.status === CohortStatus.Cancelled;
  const isCompleted = cohort.status === CohortStatus.Completed;
  const isReadOnly = isCancelled || isCompleted;
  const seatFillPercent =
    cohort.maxSeats && cohort.maxSeats > 0
      ? Math.min(100, Math.round((cohort.enrolledCount / cohort.maxSeats) * 100))
      : null;

  return (
    <div className={`flex flex-col gap-5 pt-2 ${isReadOnly ? "opacity-85" : ""}`}>
      {/* Back link */}
      <div>
        <Link
          href={backPath}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted-foreground transition-colors hover:text-brand sm:text-sm"
        >
          <ArrowLeft className="size-4" />
          <span>Back to {isAdminBatches ? "Batches" : "Student Batches"}</span>
        </Link>
      </div>

      {/* Read-only Banner */}
      {isCancelled && (
        <div className="rounded-[14px] border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-800 sm:text-sm">
          This cohort is cancelled and is read-only.
        </div>
      )}
      {isCompleted && (
        <div className="rounded-[14px] border border-teal-200 bg-teal-50 px-4 py-3 text-xs font-medium text-teal-800 sm:text-sm">
          This cohort is completed and is read-only.
        </div>
      )}

      {/* Header Row (Contests-style) */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex flex-col gap-1.5">
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-[28px]">
              {cohort.name}
            </h1>
            <span className="inline-flex items-center rounded-md border border-border bg-muted/40 px-2.5 py-0.5 font-mono text-xs font-semibold text-foreground">
              {cohort.code}
            </span>
            <CohortTypeBadge type={cohort.cohortType} />
            <CohortStatusBadge status={cohort.status} />
            {cohort.progressLabel && (
              <span className="rounded-full border border-brand/20 bg-brand/10 px-2.5 py-0.5 text-xs font-semibold text-brand">
                {cohort.progressLabel}
              </span>
            )}
          </div>

          {cohort.description && (
            <p className="text-sm text-muted-foreground">{cohort.description}</p>
          )}

          <div className="mt-0.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
            <span className="inline-flex items-center gap-1.5">
              <Calendar className="size-3.5 shrink-0" />
              {formatDisplayDate(cohort.startDate)} – {formatDisplayDate(cohort.endDate)} ({cohort.timezone})
            </span>
            <span>Mode: {deliveryModeLabel(cohort.deliveryMode)}</span>
            {cohort.cohortType === CohortType.University && cohort.universityName && (
              <span>
                {cohort.universityName}
                {cohort.programmeName ? ` • ${cohort.programmeName}` : ""}
              </span>
            )}
            {(() => {
              const sems = cohort.semesters?.length
                ? cohort.semesters
                : cohort.currentSemester
                  ? [cohort.currentSemester]
                  : [];
              return sems.length > 0 ? (
                <span>{sems.map((s) => `Sem ${s}`).join(", ")}</span>
              ) : null;
            })()}
            {cohort.cohortType === CohortType.Public && cohort.courseName && (
              <span>Course: {cohort.courseName}</span>
            )}
            {cohort.leadInstructorName && <span>Instructor: {cohort.leadInstructorName}</span>}
          </div>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-auto">
          {cohort.cohortType === CohortType.Public && cohort.slug && (
            <Link
              href={`/cohorts/${encodeURIComponent(cohort.slug)}`}
              className="inline-flex h-10 items-center gap-2 rounded-md border border-brand/25 bg-muted/40 px-3.5 text-sm font-medium text-foreground transition-colors hover:bg-brand-tint"
            >
              <ExternalLink className="size-4 text-brand" />
              <span>Public Page</span>
            </Link>
          )}
          {!isReadOnly && canEditCohort && cohort.cohortType !== CohortType.Public && (
            <Button
              type="button"
              variant="outline"
              onClick={() => setIsEditOpen(true)}
              className="h-10 gap-2 rounded-md border-brand/25 bg-muted/40 px-4 text-sm font-medium text-foreground hover:bg-brand-tint cursor-pointer"
            >
              <Pencil className="size-3.5 text-brand" />
              Edit Cohort
            </Button>
          )}
        </div>
      </div>

      {/* 4 KPI Stat Cards (Contests-style) */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {/* Card 1: Enrolled Students */}
        <div className="flex flex-col justify-between rounded-[18px] border border-emerald-200 bg-gradient-to-br from-emerald-50 via-emerald-50/40 to-white p-5 shadow-[0px_4px_16px_0px_rgba(16,185,129,0.08)] dark:border-emerald-900/50 dark:from-emerald-950/30 dark:via-card dark:to-card">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
              Enrolled Students
            </span>
            <div className="flex size-9 items-center justify-center rounded-[10px] bg-emerald-500 text-white shadow-xs">
              <Users className="size-4" />
            </div>
          </div>
          <div className="mt-3 flex min-h-[38px] items-center gap-2.5">
            <span className="text-2xl font-bold tabular-nums text-foreground">
              {cohort.enrolledCount} / {cohort.maxSeats ?? "∞"}
            </span>
            {seatFillPercent !== null && (
              <span className="inline-flex items-center gap-1 rounded-full bg-white/90 px-2 py-0.5 text-[11px] font-semibold text-emerald-600 ring-1 ring-emerald-200 dark:bg-emerald-950/60 dark:ring-emerald-800">
                <span className="size-1.5 rounded-full bg-emerald-500" aria-hidden="true" />
                {seatFillPercent}% filled
              </span>
            )}
          </div>
          <p className="mt-1.5 text-xs text-emerald-700/80 dark:text-emerald-400/80">
            Active cohort roster
          </p>
        </div>

        {/* Card 2: Seats Left */}
        <div className="flex flex-col justify-between rounded-[18px] border border-brand/25 bg-gradient-to-br from-brand-tint via-muted/30 to-white p-5 shadow-[0px_4px_16px_0px_rgba(51,70,201,0.08)] dark:via-card dark:to-card">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-brand">
              Seats Left
            </span>
            <div className="flex size-9 items-center justify-center rounded-[10px] bg-brand text-white shadow-xs">
              <Ticket className="size-4" />
            </div>
          </div>
          <div className="mt-3 flex min-h-[38px] items-center gap-2.5">
            <span className="text-2xl font-bold tabular-nums text-foreground">
              {cohort.seatsLeft === null || cohort.seatsLeft === undefined
                ? "Unlimited"
                : cohort.seatsLeft}
            </span>
            <span className="rounded-full bg-white/90 px-2 py-0.5 text-[11px] font-semibold text-brand ring-1 ring-brand/25 dark:bg-card">
              Capacity
            </span>
          </div>
          <p className="mt-1.5 text-xs text-muted-foreground">
            {cohort.maxSeats ? `Max capacity ${cohort.maxSeats} seats` : "No seat cap configured"}
          </p>
        </div>

        {/* Card 3: Enrollment State */}
        <div className="flex flex-col justify-between rounded-[18px] border border-purple-200 bg-gradient-to-br from-purple-50 via-purple-50/40 to-white p-5 shadow-[0px_4px_16px_0px_rgba(109,40,217,0.08)] dark:border-purple-900/50 dark:from-purple-950/30 dark:via-card dark:to-card">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-purple-700 dark:text-purple-400">
              Enrollment State
            </span>
            <div className="flex size-9 items-center justify-center rounded-[10px] bg-purple-600 text-white shadow-xs">
              <ShieldCheck className="size-4" />
            </div>
          </div>
          <div className="mt-3 flex min-h-[38px] items-center gap-2.5">
            <span className="text-2xl font-bold text-foreground">
              {cohort.enrollmentState}
            </span>
          </div>
          <p className="mt-1.5 text-xs text-muted-foreground">
            {deliveryModeLabel(cohort.deliveryMode)} delivery
          </p>
        </div>

        {/* Card 4: Programme / Price */}
        <div className="flex flex-col justify-between rounded-[18px] border border-amber-200 bg-gradient-to-br from-amber-50 via-amber-50/40 to-white p-5 shadow-[0px_4px_16px_0px_rgba(245,158,11,0.08)] dark:border-amber-900/50 dark:from-amber-950/30 dark:via-card dark:to-card">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-amber-700 dark:text-amber-400">
              {cohort.cohortType === CohortType.University ? "Programme" : "Price"}
            </span>
            <div className="flex size-9 items-center justify-center rounded-[10px] bg-amber-500 text-white shadow-xs">
              <Layers className="size-4" />
            </div>
          </div>
          <div className="mt-3 flex min-h-[38px] items-center gap-2.5">
            <span
              className="truncate text-2xl font-bold text-foreground"
              title={
                cohort.cohortType === CohortType.University
                  ? cohort.programmeName || "—"
                  : !cohort.price || cohort.price === 0
                    ? "Free"
                    : `${cohort.currency ?? "INR"} ${cohort.price}`
              }
            >
              {cohort.cohortType === CohortType.University
                ? cohort.programmeCode || "—"
                : !cohort.price || cohort.price === 0
                  ? "Free"
                  : `${cohort.currency ?? "INR"} ${cohort.price}`}
            </span>
          </div>
          <p className="mt-1.5 truncate text-xs text-muted-foreground">
            {cohort.cohortType === CohortType.University
              ? cohort.universityName || "University batch"
              : "Public cohort access"}
          </p>
        </div>
      </div>

      {/* Pure Underline Tabs (Contests-style) */}
      <div className="flex items-center gap-6 border-b border-border">
        {[
          { key: "students" as const, label: `Students (${members.length})`, icon: Users },
          { key: "courses" as const, label: "Courses", icon: BookOpen },
          { key: "mentors" as const, label: "Mentors", icon: UserCheck },
        ].map((t) => {
          const Icon = t.icon;
          const active = tab === t.key;
          return (
            <button
              key={t.key}
              type="button"
              onClick={() => setTab(t.key)}
              className={`inline-flex items-center gap-2 border-b-2 -mb-px px-1 py-2.5 text-sm transition-colors cursor-pointer ${active
                ? "border-brand font-semibold text-brand"
                : "border-transparent font-medium text-muted-foreground hover:border-border hover:text-foreground"
                }`}
            >
              <Icon className="size-4" />
              <span>{t.label}</span>
            </button>
          );
        })}
      </div>

      {/* Tab Content: Students */}
      {tab === "students" && (
        <CohortStudentsDataTable
          members={members}
          isLoading={isMembersLoading}
          isCancelled={isReadOnly}
          canAddMembers={canAddMembers}
          canEditCohort={canEditCohort}
          onExportCsv={handleExportCsv}
          onAddStudent={() => setIsAddStudentOpen(true)}
          onTransfer={(m) => setTransferTarget(m)}
          onWithdraw={(m) => setWithdrawTarget(m)}
        />
      )}

      {/* Tab Content: Courses */}
      {tab === "courses" && (
        <div className="flex flex-col gap-4 rounded-[18px] border border-border bg-card p-6 shadow-[0px_4px_16px_0px_rgba(79,47,224,0.06)]">
          <div className="flex items-center justify-between border-b border-border/60 pb-3.5">
            <div className="flex items-center gap-2.5">
              <div className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-brand/10 text-brand">
                <BookOpen className="size-4" />
              </div>
              <h2 className="text-[15px] font-semibold text-foreground">Assigned Courses</h2>
            </div>
            <Link
              href={coursesBasePath}
              className="text-xs font-semibold text-brand hover:underline"
            >
              Manage Courses →
            </Link>
          </div>
          {cohort.courseName ? (
            <div className="flex items-center justify-between rounded-xl border border-border/80 bg-muted/30 p-4">
              <div className="flex items-center gap-3">
                <BookOpen className="size-5 text-brand" />
                <span className="font-semibold text-foreground">{cohort.courseName}</span>
              </div>
              <span className="rounded-full bg-brand/10 px-2.5 py-0.5 text-xs font-semibold text-brand">
                Primary Course
              </span>
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">
              Courses for university batches are managed under{" "}
              <Link href={coursesBasePath} className="font-semibold text-brand hover:underline">
                Institute Courses
              </Link>.
            </p>
          )}
        </div>
      )}

      {/* Tab Content: Mentors */}
      {tab === "mentors" && (
        <div className="flex flex-col gap-4 rounded-[18px] border border-border bg-card p-6 shadow-[0px_4px_16px_0px_rgba(79,47,224,0.06)]">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border/60 pb-3.5">
            <div className="flex items-center gap-2.5">
              <div className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-brand/10 text-brand">
                <UserCheck className="size-4" />
              </div>
              <div>
                <h2 className="text-[15px] font-semibold text-foreground">Faculty Mentors</h2>
                <p className="text-xs text-muted-foreground">
                  View assigned mentors and manage mentor invitations for this batch.
                </p>
              </div>
            </div>
            {!isReadOnly && canEditCohort && (
              <Button
                type="button"
                size="sm"
                onClick={() => setIsInviteMentorOpen(true)}
                className="rounded-lg bg-brand text-white hover:bg-brand/90 gap-1.5"
              >
                <UserPlus className="size-4" />
                Invite Mentor
              </Button>
            )}
          </div>

          {isMentorsLoading ? (
            <div className="flex flex-col gap-3">
              <Skeleton className="h-16 w-full rounded-xl" />
              <Skeleton className="h-16 w-full rounded-xl" />
            </div>
          ) : assignedMentors.length === 0 && pendingMentorInvites.length === 0 ? (
            <div className="flex flex-col items-center justify-center gap-3 rounded-xl border border-dashed border-border bg-muted/20 py-12 text-center">
              <UserCheck className="size-8 text-muted-foreground" />
              <div>
                <div className="text-sm font-semibold text-foreground">No mentors assigned yet</div>
                <p className="mt-1 text-xs text-muted-foreground">
                  Mentor invitations and assignments for this batch will appear here.
                </p>
              </div>
              {!isReadOnly && canEditCohort && (
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => setIsInviteMentorOpen(true)}
                  className="rounded-lg gap-1.5"
                >
                  <UserPlus className="size-4" />
                  Invite Mentor
                </Button>
              )}
            </div>
          ) : (
            <div className="flex flex-col gap-3">
              {assignedMentors.map((mentor) => (
                <div
                  key={mentor.id}
                  className="flex items-center justify-between gap-3 rounded-xl border border-border/80 bg-muted/30 p-4"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="flex size-9 shrink-0 items-center justify-center rounded-full bg-brand/10 text-brand">
                      <UserCheck className="size-4" />
                    </div>
                    <div className="min-w-0">
                      <div className="truncate font-semibold text-foreground">{mentor.fullName}</div>
                      <div className="truncate text-xs text-muted-foreground">
                        {mentor.isLead ? "Lead Mentor" : mentor.title || "Faculty Mentor"}
                        {mentor.email ? ` • ${mentor.email}` : ""}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="inline-flex items-center rounded-full bg-brand/10 px-2.5 py-0.5 text-xs font-semibold text-brand">
                      {mentor.isLead ? "Lead Mentor" : "Assigned"}
                    </span>
                    {!isReadOnly && canEditCohort && !mentor.isLead && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        disabled={removeMentorMutation.isPending}
                        onClick={() =>
                          setRemoveMentorTarget({
                            id: mentor.id,
                            label: mentor.fullName,
                            isInvitation: false,
                          })
                        }
                        className="size-8 text-muted-foreground hover:text-destructive"
                        aria-label={`Remove ${mentor.fullName}`}
                      >
                        <Trash2 className="size-4" />
                      </Button>
                    )}
                  </div>
                </div>
              ))}

              {pendingMentorInvites.map((invite) => (
                <div
                  key={invite.id}
                  className="flex items-center justify-between gap-3 rounded-xl border border-dashed border-border bg-card p-4"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="flex size-9 shrink-0 items-center justify-center rounded-full bg-amber-50 text-amber-600 dark:bg-amber-950/40 dark:text-amber-400">
                      <Mail className="size-4" />
                    </div>
                    <div className="min-w-0">
                      <div className="truncate font-semibold text-foreground">{invite.email}</div>
                      <div className="text-xs text-muted-foreground">
                        Invited {formatDisplayDate(invite.createdAt)} • Expires {formatDisplayDate(invite.expiresAt)}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="inline-flex items-center rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-semibold text-amber-700 dark:bg-amber-950/40 dark:text-amber-300">
                      {invite.status}
                    </span>
                    {!isReadOnly && canEditCohort && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        disabled={removeMentorMutation.isPending}
                        onClick={() =>
                          setRemoveMentorTarget({
                            id: invite.id,
                            label: invite.email,
                            isInvitation: true,
                          })
                        }
                        className="size-8 text-muted-foreground hover:text-destructive"
                        aria-label={`Revoke invitation for ${invite.email}`}
                      >
                        <Trash2 className="size-4" />
                      </Button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Modals */}
      <AddCohortStudentsModal
        open={isAddStudentOpen}
        onOpenChange={setIsAddStudentOpen}
        cohortId={cohort.id}
        cohortName={cohort.name}
        existingMembers={members}
      />

      <InviteMentorsModal
        open={isInviteMentorOpen}
        onOpenChange={setIsInviteMentorOpen}
        cohortId={cohort.id}
        cohortName={cohort.name}
        existingMentorEmails={existingMentorEmails}
      />

      {isEditOpen && (
        <CohortFormModal
          open={isEditOpen}
          onOpenChange={setIsEditOpen}
          cohort={cohort}
          onSuccess={() => refetch()}
        />
      )}

      {/* Withdraw Dialog */}
      <Dialog
        open={Boolean(withdrawTarget)}
        onOpenChange={(o) => {
          if (!o) {
            setWithdrawTarget(null);
            setWithdrawReason("");
          }
        }}
      >
        <DialogContent className="sm:max-w-[440px] rounded-2xl p-6">
          <DialogHeader>
            <DialogTitle>Withdraw Student</DialogTitle>
            <DialogDescription>
              Withdraw {withdrawTarget?.fullName} from {cohort.name}.
            </DialogDescription>
          </DialogHeader>
          <div className="mt-3 flex flex-col gap-3">
            <Label htmlFor="withdraw-reason" className="text-xs font-semibold text-muted-foreground">Reason (optional)</Label>
            <Input
              id="withdraw-reason"
              value={withdrawReason}
              onChange={(e) => setWithdrawReason(e.target.value)}
              placeholder="e.g. Requested drop / moved"
            />
            <div className="mt-2 flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setWithdrawTarget(null)}>Cancel</Button>
              <Button
                type="button"
                disabled={withdrawMutation.isPending}
                onClick={handleWithdrawSubmit}
                className="bg-rose-600 text-white hover:bg-rose-700"
              >
                {withdrawMutation.isPending ? "Withdrawing..." : "Confirm Withdraw"}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Transfer Dialog */}
      <Dialog
        open={Boolean(transferTarget)}
        onOpenChange={(o) => {
          if (!o) {
            setTransferTarget(null);
            setTransferCohortSearch("");
            setTargetCohortId("");
            setTransferReason("");
          }
        }}
      >
        <DialogContent className="sm:max-w-[440px] rounded-2xl p-6">
          <DialogHeader>
            <DialogTitle>Transfer Student</DialogTitle>
            <DialogDescription>
              Move {transferTarget?.fullName} from {cohort.name} to another cohort.
            </DialogDescription>
          </DialogHeader>
          <div className="mt-3 flex flex-col gap-3">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="transfer-cohort-search" className="text-xs font-semibold text-muted-foreground">Target Cohort</Label>
              <Input
                id="transfer-cohort-search"
                value={transferCohortSearch}
                onChange={(e) => setTransferCohortSearch(e.target.value)}
                placeholder="Search cohorts by name or code..."
              />
              <Select value={targetCohortId} onValueChange={(v) => setTargetCohortId(v ?? "")}>
                <SelectTrigger className="w-full"><SelectValue placeholder="Select target cohort" /></SelectTrigger>
                <SelectContent>
                  {otherCohorts.length === 0 ? (
                    <div className="px-3 py-2 text-xs text-muted-foreground">No matching cohorts</div>
                  ) : (
                    otherCohorts.map((c) => (
                      <SelectItem key={c.id} value={c.id}>{c.name} ({c.code})</SelectItem>
                    ))
                  )}
                </SelectContent>
              </Select>
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="transfer-reason" className="text-xs font-semibold text-muted-foreground">Reason (optional)</Label>
              <Input
                id="transfer-reason"
                value={transferReason}
                onChange={(e) => setTransferReason(e.target.value)}
                placeholder="e.g. Section change"
              />
            </div>
            <div className="mt-2 flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setTransferTarget(null)}>Cancel</Button>
              <Button
                type="button"
                disabled={!targetCohortId || transferMutation.isPending}
                onClick={handleTransferSubmit}
                className="bg-brand text-white hover:bg-brand/90"
              >
                {transferMutation.isPending ? "Transferring..." : "Confirm Transfer"}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {removeMentorTarget && (
        <ConfirmDialog
          open={Boolean(removeMentorTarget)}
          onOpenChange={(o) => !o && setRemoveMentorTarget(null)}
          variant="danger"
          title={
            removeMentorTarget.isInvitation
              ? "Revoke Mentor Invitation"
              : "Remove Instructor from Batch"
          }
          description={
            removeMentorTarget.isInvitation
              ? `Are you sure you want to revoke the pending invitation for ${removeMentorTarget.label}?`
              : `Are you sure you want to remove ${removeMentorTarget.label} from ${cohort.name}? This will only unassign them from this batch.`
          }
          confirmText={removeMentorTarget.isInvitation ? "Revoke Invitation" : "Remove Instructor"}
          loading={removeMentorMutation.isPending}
          closeOnConfirm={false}
          onConfirm={async () => {
            const target = removeMentorTarget;
            try {
              await removeMentorMutation.mutateAsync(target.id);
              toast.success(
                target.isInvitation
                  ? `Revoked invitation for ${target.label}.`
                  : `Removed ${target.label} from ${cohort.name}.`,
              );
              setRemoveMentorTarget(null);
            } catch {
              toast.error(
                target.isInvitation
                  ? "Failed to revoke invitation."
                  : "Failed to remove instructor from batch.",
              );
            }
          }}
        />
      )}
    </div>
  );
}
