"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRightLeft,
  BookOpen,
  Calendar,
  Download,
  ExternalLink,
  Plus,
  Settings,
  UserMinus,
  Users,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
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
import { INSTITUTE_COURSES_PATH, INSTITUTE_STUDENTS_PATH } from "@/lib/routes";
import { useSession } from "@/lib/auth/use-session";
import { MenuType, PermissionType } from "@/services/types/enums";
import {
  CohortMemberStatus,
  CohortStatus,
  CohortType,
  type CohortMemberDto,
} from "@/services/cohorts-api";
import { useCohortDetail, useCohortMembers, useCohorts } from "../data/queries";
import {
  useExportCohortMembersMutation,
  useTransferCohortMemberMutation,
  useWithdrawCohortMemberMutation,
} from "../data/mutations";
import {
  CohortStatusBadge,
  CohortTypeBadge,
  deliveryModeLabel,
  enrollmentSourceLabel,
  MemberStatusBadge,
} from "./cohort-badges";
import { CohortFormModal } from "./cohort-form-modal";
import { AddCohortStudentsModal } from "./add-cohort-students-modal";

type DetailTab = "students" | "courses" | "settings";

function formatDate(iso: string): string {
  try {
    return new Date(iso).toLocaleDateString("en-GB", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  } catch {
    return iso.slice(0, 10);
  }
}

function getInitials(name: string): string {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? "")
    .join("") || "S";
}

export function CohortDetailPage({ cohortId }: { cohortId: string }) {
  const { can } = useSession();
  const canAddMembers = can(MenuType.InstituteStudents, PermissionType.Add);
  const canEditCohort = can(MenuType.InstituteStudents, PermissionType.Edit);

  const [tab, setTab] = useState<DetailTab>("students");
  const [isAddStudentOpen, setIsAddStudentOpen] = useState(false);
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

  const { data: cohort, isLoading, refetch } = useCohortDetail(cohortId);
  const { data: members = [], isLoading: isMembersLoading } = useCohortMembers(cohortId);
  const { data: allCohortsData } = useCohorts({
    search: debouncedTransferSearch || undefined,
    pageSize: 20,
  });

  const withdrawMutation = useWithdrawCohortMemberMutation(cohortId);
  const transferMutation = useTransferCohortMemberMutation(cohortId);
  const exportMutation = useExportCohortMembersMutation(cohortId);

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
      <div className="flex flex-col gap-6 p-6 sm:p-8 max-w-7xl mx-auto w-full">
        <Skeleton className="h-32 w-full rounded-2xl" />
        <Skeleton className="h-96 w-full rounded-2xl" />
      </div>
    );
  }

  if (!cohort) {
    return (
      <div className="p-8 max-w-4xl mx-auto text-center">
        <p className="text-slate-600">Cohort not found.</p>
        <Link href={INSTITUTE_STUDENTS_PATH} className="mt-3 inline-block text-sm font-semibold text-brand hover:underline">
          Back to Student Batches
        </Link>
      </div>
    );
  }

  const isCancelled = cohort.status === CohortStatus.Cancelled;

  return (
    <div className={`flex flex-col gap-6 p-4 sm:p-8 max-w-7xl mx-auto w-full ${isCancelled ? "opacity-80" : ""}`}>
      {/* Back link */}
      <div>
        <Link
          href={INSTITUTE_STUDENTS_PATH}
          className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-slate-600 hover:text-brand"
        >
          <ArrowLeft className="size-4" />
          <span>Back to Student Batches</span>
        </Link>
      </div>

      {/* Cancelled Read-only Banner */}
      {isCancelled && (
        <div className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs sm:text-sm font-medium text-rose-800">
          This cohort is cancelled and is read-only.
        </div>
      )}

      {/* Summary Header */}
      <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs flex flex-col gap-5">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex flex-col gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-2xl font-bold text-slate-900">{cohort.name}</h1>
              <span className="rounded-md bg-slate-100 px-2 py-0.5 font-mono text-xs font-semibold text-slate-700">
                {cohort.code}
              </span>
              <CohortTypeBadge type={cohort.cohortType} />
              <CohortStatusBadge status={cohort.status} />
              {cohort.progressLabel && (
                <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-semibold text-indigo-700">
                  {cohort.progressLabel}
                </span>
              )}
            </div>
            {cohort.description && <p className="text-sm text-slate-600">{cohort.description}</p>}
            <div className="flex flex-wrap items-center gap-4 text-xs text-slate-500">
              <span className="inline-flex items-center gap-1.5">
                <Calendar className="size-3.5" />
                {formatDate(cohort.startDate)} – {formatDate(cohort.endDate)} ({cohort.timezone})
              </span>
              <span>Mode: {deliveryModeLabel(cohort.deliveryMode)}</span>
              {cohort.cohortType === CohortType.University && cohort.universityName && (
                <span>{cohort.universityName} {cohort.programmeName ? `• ${cohort.programmeName}` : ""}</span>
              )}
              {cohort.cohortType === CohortType.Public && cohort.courseName && (
                <span>Course: {cohort.courseName}</span>
              )}
              {cohort.leadInstructorName && <span>Instructor: {cohort.leadInstructorName}</span>}
            </div>
          </div>

          <div className="flex items-center gap-2">
            {cohort.cohortType === CohortType.Public && cohort.slug && (
              <Link
                href={`/cohorts/${encodeURIComponent(cohort.slug)}`}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                <ExternalLink className="size-3.5" />
                <span>Public Page</span>
              </Link>
            )}
            {!isCancelled && canEditCohort && cohort.cohortType !== CohortType.Public && (
              <Button
                type="button"
                variant="outline"
                onClick={() => setIsEditOpen(true)}
                className="rounded-xl text-xs font-semibold"
              >
                Edit Cohort
              </Button>
            )}
          </div>
        </div>

        {/* Metrics Row */}
        <div className="grid grid-cols-2 gap-4 border-t border-slate-100 pt-4 sm:grid-cols-4">
          <div>
            <div className="text-xs font-medium text-slate-500">Enrolled Students</div>
            <div className="mt-0.5 text-lg font-bold text-slate-900">
              {cohort.enrolledCount} / {cohort.maxSeats ?? "∞"}
            </div>
          </div>
          <div>
            <div className="text-xs font-medium text-slate-500">Seats Left</div>
            <div className="mt-0.5 text-lg font-bold text-slate-900">
              {cohort.seatsLeft === null || cohort.seatsLeft === undefined ? "Unlimited" : cohort.seatsLeft}
            </div>
          </div>
          <div>
            <div className="text-xs font-medium text-slate-500">Enrollment State</div>
            <div className="mt-0.5 text-lg font-bold text-slate-900">{cohort.enrollmentState}</div>
          </div>
          <div>
            <div className="text-xs font-medium text-slate-500">
              {cohort.cohortType === CohortType.University ? "Department / Section" : "Price"}
            </div>
            <div className="mt-0.5 text-lg font-bold text-slate-900">
              {cohort.cohortType === CohortType.University
                ? [cohort.department, cohort.section].filter(Boolean).join(" • ") || "—"
                : !cohort.price || cohort.price === 0
                  ? "Free"
                  : `${cohort.currency ?? "INR"} ${cohort.price}`}
            </div>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-6 border-b border-slate-200">
        {[
          { key: "students" as const, label: `Students (${members.length})`, icon: Users },
          { key: "courses" as const, label: "Courses", icon: BookOpen },
          { key: "settings" as const, label: "Settings", icon: Settings },
        ].map((t) => {
          const Icon = t.icon;
          const active = tab === t.key;
          return (
            <button
              key={t.key}
              type="button"
              onClick={() => setTab(t.key)}
              className={`inline-flex items-center gap-2 pb-3 text-sm font-semibold border-b-2 transition-colors cursor-pointer ${
                active ? "border-brand text-brand" : "border-transparent text-slate-500 hover:text-slate-800"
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
        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs flex flex-col gap-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-base font-bold text-slate-900">Enrolled Students</h2>
            <div className="flex flex-wrap items-center gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={handleExportCsv}
                className="rounded-xl text-xs font-semibold cursor-pointer"
              >
                <Download className="size-3.5 mr-1.5" />
                Export
              </Button>
              {!isCancelled && canAddMembers && (
                <Button
                  type="button"
                  onClick={() => setIsAddStudentOpen(true)}
                  className="rounded-xl bg-brand text-white text-xs font-semibold hover:bg-brand/90 cursor-pointer"
                >
                  <Plus className="size-3.5 mr-1.5" />
                  Add / Bulk Import Students
                </Button>
              )}
            </div>
          </div>

          {isMembersLoading ? (
            <div className="flex flex-col gap-3">
              <Skeleton className="h-12 w-full rounded-xl" />
              <Skeleton className="h-12 w-full rounded-xl" />
            </div>
          ) : members.length === 0 ? (
            <div className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-dashed border-slate-200 bg-slate-50/50 py-14 text-center">
              <Users className="size-8 text-slate-400" />
              <div className="text-sm font-semibold text-slate-800">No students in this cohort yet</div>
              <p className="text-xs text-slate-500">Add students individually or upload a CSV to enroll learners.</p>
              {!isCancelled && canAddMembers && (
                <Button
                  type="button"
                  onClick={() => setIsAddStudentOpen(true)}
                  className="rounded-xl bg-brand px-4 text-xs text-white hover:bg-brand/90 cursor-pointer"
                >
                  <Plus className="size-3.5 mr-1.5" />
                  Add Student
                </Button>
              )}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50/80 text-xs font-semibold text-slate-600">
                    <th className="py-3 px-4 rounded-l-xl">Student</th>
                    <th className="py-3 px-3">Joined On</th>
                    <th className="py-3 px-3">Status</th>
                    <th className="py-3 px-3">How They Joined</th>
                    <th className="py-3 px-4 rounded-r-xl text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {members.map((m) => (
                    <tr key={m.id} className="hover:bg-slate-50/70">
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-3">
                          <div className="flex size-9 shrink-0 items-center justify-center rounded-full bg-brand/10 text-xs font-bold text-brand">
                            {getInitials(m.fullName)}
                          </div>
                          <div>
                            <div className="font-semibold text-slate-900">{m.fullName}</div>
                            <div className="text-xs text-slate-500">{m.email}</div>
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-3 text-xs text-slate-600">{formatDate(m.joinedAt)}</td>
                      <td className="py-3 px-3">
                        <MemberStatusBadge status={m.status} />
                        {m.transferredToCohortName && (
                          <div className="mt-0.5 text-[11px] text-slate-500">→ {m.transferredToCohortName}</div>
                        )}
                      </td>
                      <td className="py-3 px-3 text-xs text-slate-700">{enrollmentSourceLabel(m.enrollmentSource)}</td>
                      <td className="py-3 px-4 text-right">
                        {m.status === CohortMemberStatus.Active && !isCancelled && canEditCohort && (
                          <div className="inline-flex items-center gap-2">
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              onClick={() => setTransferTarget(m)}
                              className="h-8 rounded-lg text-xs cursor-pointer"
                            >
                              <ArrowRightLeft className="size-3.5 mr-1" />
                              Transfer
                            </Button>
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              onClick={() => setWithdrawTarget(m)}
                              className="h-8 rounded-lg text-xs text-rose-600 hover:text-rose-700 cursor-pointer"
                            >
                              <UserMinus className="size-3.5 mr-1" />
                              Withdraw
                            </Button>
                          </div>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Tab Content: Courses */}
      {tab === "courses" && (
        <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-slate-900">Assigned Courses</h2>
            <Link
              href={INSTITUTE_COURSES_PATH}
              className="text-xs font-semibold text-brand hover:underline"
            >
              Manage Courses →
            </Link>
          </div>
          {cohort.courseName ? (
            <div className="rounded-xl border border-slate-200 p-4 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <BookOpen className="size-5 text-brand" />
                <span className="font-semibold text-slate-900">{cohort.courseName}</span>
              </div>
              <span className="text-xs text-slate-500">Primary Course</span>
            </div>
          ) : (
            <p className="text-sm text-slate-500">
              Courses for university batches are managed under{" "}
              <Link href={INSTITUTE_COURSES_PATH} className="font-semibold text-brand hover:underline">
                Institute Courses
              </Link>.
            </p>
          )}
        </div>
      )}

      {/* Tab Content: Settings */}
      {tab === "settings" && (
        <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs flex items-center justify-between">
          <div>
            <h2 className="text-base font-bold text-slate-900">Cohort Settings</h2>
            <p className="text-xs sm:text-sm text-slate-500">Update dates, seat limits, visibility, or status.</p>
          </div>
          {!isCancelled && canEditCohort && (
            <Button type="button" onClick={() => setIsEditOpen(true)} className="rounded-xl bg-brand text-white hover:bg-brand/90 cursor-pointer">
              Edit Settings
            </Button>
          )}
        </div>
      )}

      {/* Modals */}
      <AddCohortStudentsModal
        open={isAddStudentOpen}
        onOpenChange={setIsAddStudentOpen}
        cohortId={cohort.id}
        cohortName={cohort.name}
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
      <Dialog open={Boolean(withdrawTarget)} onOpenChange={(o) => !o && setWithdrawTarget(null)}>
        <DialogContent className="sm:max-w-[440px] rounded-2xl p-6">
          <DialogHeader>
            <DialogTitle>Withdraw Student</DialogTitle>
            <DialogDescription>
              Withdraw {withdrawTarget?.fullName} from {cohort.name}.
            </DialogDescription>
          </DialogHeader>
          <div className="mt-3 flex flex-col gap-3">
            <Label className="text-xs font-semibold text-slate-600">Reason (optional)</Label>
            <Input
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
              <Label className="text-xs font-semibold text-slate-600">Target Cohort</Label>
              <Input
                value={transferCohortSearch}
                onChange={(e) => setTransferCohortSearch(e.target.value)}
                placeholder="Search cohorts by name or code..."
              />
              <Select value={targetCohortId} onValueChange={(v) => setTargetCohortId(v ?? "")}>
                <SelectTrigger><SelectValue placeholder="Select target cohort" /></SelectTrigger>
                <SelectContent>
                  {otherCohorts.length === 0 ? (
                    <div className="px-3 py-2 text-xs text-slate-500">No matching cohorts</div>
                  ) : (
                    otherCohorts.map((c) => (
                      <SelectItem key={c.id} value={c.id}>{c.name} ({c.code})</SelectItem>
                    ))
                  )}
                </SelectContent>
              </Select>
            </div>
            <div className="flex flex-col gap-1.5">
              <Label className="text-xs font-semibold text-slate-600">Reason (optional)</Label>
              <Input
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
    </div>
  );
}
