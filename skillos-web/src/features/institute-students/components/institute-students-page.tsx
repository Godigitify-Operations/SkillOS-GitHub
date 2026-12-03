"use client";

import { useState } from "react";
import {
  GraduationCap,
  Mail,
  UserCheck,
  UserPlus,
  Users,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { SkeletonScreen } from "@/components/shared/skeleton-screen";
import { useInstituteBatches, useInstituteStudents } from "../data/queries";
import { OnboardInviteWizardModal } from "./invite-modal/onboard-invite-wizard-modal";
import { StudentsRosterTable } from "./students-roster-table";

export function InstituteStudentsPageSkeleton() {
  return (
    <SkeletonScreen label="Loading institute students & cohorts" className="flex flex-col gap-6 p-4 sm:p-8 max-w-7xl mx-auto w-full">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-col gap-2">
          <div className="flex items-center gap-2">
            <Skeleton className="h-8 w-60 rounded-lg sm:h-9 sm:w-72" />
            <Skeleton className="h-5 w-24 rounded-full" />
          </div>
          <Skeleton className="h-4 w-72 rounded-md sm:w-96" />
        </div>
        <Skeleton className="h-10 w-48 rounded-xl" />
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Skeleton className="h-24 rounded-2xl" />
        <Skeleton className="h-24 rounded-2xl" />
        <Skeleton className="h-24 rounded-2xl" />
      </div>

      <Skeleton className="h-96 rounded-2xl" />

      <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs">
        <div className="flex items-center justify-between border-b border-slate-100 pb-4 mb-4">
          <Skeleton className="h-5 w-48 rounded" />
          <Skeleton className="h-4 w-32 rounded" />
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <Skeleton className="h-[108px] rounded-xl" />
          <Skeleton className="h-[108px] rounded-xl" />
          <Skeleton className="h-[108px] rounded-xl" />
        </div>
      </div>
    </SkeletonScreen>
  );
}

export function InstituteStudentsPage() {
  const { data: batchData, isLoading: isBatchesLoading, refetch: refetchBatches } = useInstituteBatches();
  const [isInviteModalOpen, setIsInviteModalOpen] = useState(false);

  const {
    data: studentsData,
    isLoading: isStudentsLoading,
    refetch: refetchStudents,
  } = useInstituteStudents();

  const batches = batchData?.batches || [];
  const students = studentsData?.items || [];
  const totalEnrolled = Math.max(
    batches.reduce((acc, b) => acc + b.studentCount, 0),
    students.filter((s) => s.status.toLowerCase() === "enrolled").length,
  );
  const totalCohorts = Math.max(
    batches.length,
    students.length > 0
      ? new Set(students.map((s) => s.cohortName || "General Pool")).size
      : 0,
  );
  const totalPending = students.filter(
    (s) => s.status.toLowerCase() === "pending" || s.status.toLowerCase() === "invited"
  ).length;

  const handleRefreshAll = () => {
    refetchBatches();
    refetchStudents();
  };

  return (
    <div className="flex flex-col gap-5 pt-2">
      {/* 1. Header with Onboard & Invite Students Button */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-col gap-1">
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-2xl font-bold tracking-tight text-[#16163A] sm:text-[28px]">
              Students &amp; Cohorts
            </h1>
            <span className="rounded-full border border-[#DCE3FD] bg-[#ECF1FE] px-2.5 py-0.5 text-xs font-semibold text-[#3346C9]">
              {batchData?.universityName || "Institute"}
            </span>
          </div>
          <p className="text-sm text-[#5B5F7A]">
            Manage your enrolled students, academic cohorts, and dispatch invitations.
          </p>
        </div>

        {/* CTA Trigger for Onboard & Invite Wizard */}
        <Button
          type="button"
          onClick={() => setIsInviteModalOpen(true)}
          className="inline-flex h-10 items-center gap-2 rounded-md bg-[#3346C9] px-4.5 text-sm font-semibold text-white shadow-xs hover:bg-[#2838A6] cursor-pointer"
        >
          <UserPlus className="size-4" />
          <span>Onboard &amp; Invite Students</span>
        </Button>
      </div>

      {/* 2. Metric Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="flex items-center justify-between gap-4 rounded-[18px] border border-[#DCE3FD] bg-gradient-to-br from-[#EEF2FF] via-[#F7F9FF] to-white p-5 shadow-[0px_4px_16px_0px_rgba(51,70,201,0.08)]">
          <div className="flex flex-col">
            <span className="text-xs font-semibold uppercase tracking-wider text-[#3346C9]">
              Total Cohorts
            </span>
            {isBatchesLoading ? (
              <Skeleton className="mt-2 h-7 w-12 rounded-md" />
            ) : (
              <span className="mt-1.5 text-2xl font-bold tabular-nums text-[#16163A]">
                {totalCohorts}
              </span>
            )}
            <span className="mt-1 text-xs text-[#5B5F7A]">Active academic batches</span>
          </div>
          <div className="flex size-11 shrink-0 items-center justify-center rounded-[12px] bg-[#3346C9] text-white shadow-xs">
            <Users className="size-5" />
          </div>
        </div>

        <div className="flex items-center justify-between gap-4 rounded-[18px] border border-[#A7F3D0] bg-gradient-to-br from-[#ECFDF5] via-[#F4FDF9] to-white p-5 shadow-[0px_4px_16px_0px_rgba(16,185,129,0.08)]">
          <div className="flex flex-col">
            <span className="text-xs font-semibold uppercase tracking-wider text-[#047857]">
              Enrolled Students
            </span>
            {isBatchesLoading || isStudentsLoading ? (
              <Skeleton className="mt-2 h-7 w-16 rounded-md" />
            ) : (
              <span className="mt-1.5 text-2xl font-bold tabular-nums text-[#16163A]">
                {totalEnrolled}
              </span>
            )}
            <span className="mt-1 text-xs text-[#047857]/80">Verified portal accounts</span>
          </div>
          <div className="flex size-11 shrink-0 items-center justify-center rounded-[12px] bg-[#10B981] text-white shadow-xs">
            <UserCheck className="size-5" />
          </div>
        </div>

        <div className="flex items-center justify-between gap-4 rounded-[18px] border border-[#FDE68A] bg-gradient-to-br from-[#FFFBEB] via-[#FFFDF5] to-white p-5 shadow-[0px_4px_16px_0px_rgba(245,158,11,0.08)]">
          <div className="flex flex-col">
            <span className="text-xs font-semibold uppercase tracking-wider text-[#B45309]">
              Pending Invitations
            </span>
            {isStudentsLoading ? (
              <Skeleton className="mt-2 h-7 w-12 rounded-md" />
            ) : (
              <span className="mt-1.5 text-2xl font-bold tabular-nums text-[#16163A]">
                {totalPending}
              </span>
            )}
            <span className="mt-1 text-xs text-[#5B5F7A]">Awaiting student activation</span>
          </div>
          <div className="flex size-11 shrink-0 items-center justify-center rounded-[12px] bg-[#F59E0B] text-white shadow-xs">
            <Mail className="size-5" />
          </div>
        </div>
      </div>

      {/* 3. Students Roster DataTable (Section 2 - Central Focus) */}
      <StudentsRosterTable
        students={students}
        cohorts={batches}
        isLoading={isStudentsLoading}
        onOpenInviteModal={() => setIsInviteModalOpen(true)}
      />

      {/* 4. Configured Cohorts & Batches (Section 3) */}
      <div className="rounded-[18px] border border-[#EDEBF8] bg-white p-6 shadow-[0px_4px_16px_0px_rgba(79,47,224,0.06)]">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-[#F1F0FA] pb-4">
          <h2 className="text-base font-bold text-[#16163A]">Configured Cohorts &amp; Batches</h2>
          <span className="text-xs font-medium text-[#5B5F7A]">
            Active in {batchData?.universityName || "Institution"}
          </span>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {isBatchesLoading ? (
            <>
              <Skeleton className="h-[108px] rounded-xl" />
              <Skeleton className="h-[108px] rounded-xl" />
              <Skeleton className="h-[108px] rounded-xl" />
            </>
          ) : (
            batches.map((batch) => (
              <div
                key={batch.name}
                className="flex flex-col justify-between rounded-xl border border-slate-200/90 bg-slate-50/50 p-4 transition-all hover:bg-white hover:border-slate-300 hover:shadow-xs"
              >
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-2.5">
                    <div className="flex size-9 items-center justify-center rounded-lg bg-brand/10 text-brand">
                      <GraduationCap className="size-5" />
                    </div>
                    <div className="flex flex-col">
                      <span className="text-sm font-semibold text-slate-900">{batch.name}</span>
                      <span className="text-xs text-slate-500">
                        {batch.code ? (
                          <span className="font-mono text-[0.6875rem] font-semibold text-brand bg-brand/5 px-1.5 py-0.5 rounded-md border border-brand/20">
                            {batch.code}
                          </span>
                        ) : (
                          "Academic Cohort"
                        )}
                      </span>
                    </div>
                  </div>
                  <span className="rounded-full bg-white px-2.5 py-0.5 text-xs font-bold text-slate-700 border border-slate-200">
                    {batch.studentCount} students
                  </span>
                </div>

                <div className="mt-4 pt-3 border-t border-slate-200/60 flex items-center justify-between text-xs">
                  <span className="text-slate-500">Status</span>
                  <span className="font-semibold text-emerald-600">Active</span>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {/* 5. The Onboard & Invite Wizard Modal */}
      <OnboardInviteWizardModal
        open={isInviteModalOpen}
        onOpenChange={setIsInviteModalOpen}
        onSuccess={handleRefreshAll}
        existingStudents={students}
      />
    </div>
  );
}
