"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { INSTITUTE_STUDENTS_PATH } from "@/lib/routes";
import { GraduationCap } from "lucide-react";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { CohortMemberStatus, type CohortMemberDto } from "@/services/cohorts-api";
import type {
  StudentInvitationDto,
  StudentInviteItemDto,
} from "@/services/institute-students-api";
import { useCohortDetail } from "../data/queries";
import { useInviteCohortStudentsMutation } from "../data/mutations";
import {
  StepChooseInviteMethod,
  type InviteMethod,
} from "@/features/admin-learners/components/invite-modal/step-choose-invite-method";
import { StepUploadCsv } from "@/features/admin-learners/components/invite-modal/step-upload-csv";
import { StepManualEmails } from "@/features/admin-learners/components/invite-modal/step-manual-emails";
import { StepReviewInvitations } from "@/features/admin-learners/components/invite-modal/step-review-invitations";
import { StepInvitationsDispatched } from "@/features/admin-learners/components/invite-modal/step-invitations-dispatched";

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  cohortId: string;
  cohortName: string;
  existingMembers?: CohortMemberDto[];
  onSuccess?: () => void;
  onViewRoster?: () => void;
}

type WizardStep = 1 | 2 | 3 | 4;

export function AddCohortStudentsModal({
  open,
  onOpenChange,
  cohortId,
  cohortName,
  existingMembers = [],
  onSuccess,
  onViewRoster,
}: Props) {
  const router = useRouter();
  const [step, setStep] = useState<WizardStep>(1);
  const [method, setMethod] = useState<InviteMethod>("csv");
  const [semesterOverride, setSemesterOverride] = useState<string>("");
  const [students, setStudents] = useState<StudentInviteItemDto[]>([]);
  const [dispatchedLinks, setDispatchedLinks] = useState<StudentInvitationDto[]>([]);
  const [submitError, setSubmitError] = useState<string | null>(null);
  // Batch members as they were when the invite was sent; see StepInvitationsDispatched.
  const [preSubmitBatchEmails, setPreSubmitBatchEmails] = useState<string[]>([]);

  const { data: cohortDetail, isLoading: isDetailLoading } = useCohortDetail(
    open ? cohortId : "",
  );

  const resolvedCohortName = cohortDetail?.name ?? cohortName;

  const availableSemesters = useMemo(() => {
    if (!cohortDetail) return [];
    if (cohortDetail.semesters && cohortDetail.semesters.length > 0) {
      return [...new Set(cohortDetail.semesters)].sort((a, b) => a - b);
    }
    return cohortDetail.currentSemester ? [cohortDetail.currentSemester] : [];
  }, [cohortDetail]);

  const selectedSemester =
    availableSemesters.length === 1
      ? String(availableSemesters[0])
      : availableSemesters.includes(Number(semesterOverride))
        ? semesterOverride
        : "";

  const existingBatchEmails = useMemo(
    () =>
      existingMembers
        .filter((m) => m.status === CohortMemberStatus.Active || m.isPendingInvite)
        .map((m) => m.email.trim().toLowerCase())
        .filter(Boolean),
    [existingMembers],
  );

  const seatsLeft = cohortDetail?.seatsLeft ?? null;
  const maxSeats = cohortDetail?.maxSeats ?? null;
  const isBatchFull = maxSeats != null && seatsLeft !== null && seatsLeft <= 0;

  const inviteMutation = useInviteCohortStudentsMutation(cohortId, resolvedCohortName);

  const handleReset = () => {
    setStep(1);
    setSemesterOverride("");
    setStudents([]);
    setDispatchedLinks([]);
    setSubmitError(null);
  };

  const handleClose = (isOpen: boolean) => {
    if (!isOpen) handleReset();
    onOpenChange(isOpen);
  };

  const handleSubmitInvitations = async (studentsOverride?: StudentInviteItemDto[]) => {
    const payloadStudents = studentsOverride ?? students;
    if (payloadStudents.length === 0 || !cohortId) return;

    if (maxSeats != null && seatsLeft !== null) {
      const existingSet = new Set(existingBatchEmails);
      const netNewCount = new Set(
        payloadStudents
          .map((s) => s.email.trim().toLowerCase())
          .filter((e) => e && !existingSet.has(e)),
      ).size;

      if (netNewCount > seatsLeft) {
        setSubmitError(
          seatsLeft <= 0
            ? `${resolvedCohortName} is at full capacity (${maxSeats}/${maxSeats} seats occupied). Remove or revoke existing entries before inviting more students.`
            : `${resolvedCohortName} only has ${seatsLeft} seat${seatsLeft === 1 ? "" : "s"} remaining (max ${maxSeats}), but you selected ${netNewCount} new student${netNewCount === 1 ? "" : "s"}.`,
        );
        return;
      }
    }

    setSubmitError(null);
    setPreSubmitBatchEmails(existingBatchEmails);

    try {
      const response = await inviteMutation.mutateAsync({
        items: payloadStudents,
        cohortId,
        cohortName: resolvedCohortName,
        semester: selectedSemester ? Number(selectedSemester) : null,
      });
      if (response.data) {
        setStudents(payloadStudents);
        setDispatchedLinks(response.data);
        setStep(4);
        onSuccess?.();
      }
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : "Failed to dispatch invitations. Please try again.";
      setSubmitError(message);
    }
  };

  const canProceedStep1 =
    Boolean(cohortId) &&
    !isDetailLoading &&
    !isBatchFull &&
    (availableSemesters.length === 0 || Boolean(selectedSemester));

  const batchDisplayLabel = selectedSemester
    ? `${resolvedCohortName} (Sem ${selectedSemester})`
    : resolvedCohortName;

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="w-full sm:max-w-[620px] max-h-[90vh] overflow-y-auto rounded-3xl p-6 sm:p-8 bg-card text-card-foreground border border-border shadow-2xl">
        {step === 1 && (
          <StepChooseInviteMethod
            selectedMethod={method}
            onSelectMethod={setMethod}
            canProceed={canProceedStep1}
            onNext={() => setStep(2)}
            onBack={() => handleClose(false)}
          >
            <div className="flex flex-col gap-3 rounded-2xl border border-border bg-muted/20 p-4">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
                  <GraduationCap className="size-4 text-brand" />
                  <span>Target Batch:</span>
                  <span className="font-semibold text-foreground">{resolvedCohortName}</span>
                </div>
                {maxSeats != null && seatsLeft !== null && (
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                      isBatchFull
                        ? "bg-rose-500/10 text-rose-600 dark:text-rose-400"
                        : "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400"
                    }`}
                  >
                    {isBatchFull ? "Batch full (0 seats left)" : `${seatsLeft} of ${maxSeats} seats left`}
                  </span>
                )}
              </div>
              {isBatchFull && (
                <div className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700 dark:border-rose-900/50 dark:bg-rose-950/30 dark:text-rose-300">
                  This batch has reached its maximum capacity of {maxSeats} student{maxSeats === 1 ? "" : "s"}. Increase batch capacity or remove/revoke existing students before inviting more.
                </div>
              )}

              <div className="flex flex-col gap-2">
                <Label className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
                  Semester {availableSemesters.length > 0 && <span className="text-rose-500">*</span>}
                </Label>
                {isDetailLoading ? (
                  <Skeleton className="h-11 w-full rounded-xl" />
                ) : (
                  <Select
                    value={selectedSemester}
                    onValueChange={(val) => setSemesterOverride(val || "")}
                    disabled={availableSemesters.length === 0}
                  >
                    <SelectTrigger className="h-11 w-full rounded-xl border-border bg-background text-xs sm:text-sm font-medium shadow-xs focus:ring-2 focus:ring-brand">
                      <SelectValue
                        placeholder={
                          availableSemesters.length === 0
                            ? "No semesters configured"
                            : "Select semester"
                        }
                      >
                        <span className={selectedSemester ? "text-foreground" : "text-muted-foreground font-normal"}>
                          {selectedSemester
                            ? `Semester ${selectedSemester}`
                            : availableSemesters.length === 0
                              ? "No semesters configured"
                              : "Select semester"}
                        </span>
                      </SelectValue>
                    </SelectTrigger>
                    <SelectContent className="rounded-xl border-border">
                      {availableSemesters.map((sem) => (
                        <SelectItem key={sem} value={String(sem)} className="py-2.5 text-xs sm:text-sm">
                          Semester {sem}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              </div>
            </div>
          </StepChooseInviteMethod>
        )}

        {step === 2 && method === "csv" && (
          <StepUploadCsv
            onParsedStudents={(parsed) => setStudents(parsed)}
            onNext={() => setStep(3)}
            onBack={() => setStep(1)}
          />
        )}

        {step === 2 && method === "manual" && (
          <StepManualEmails
            isSubmitting={inviteMutation.isPending}
            submitError={submitError}
            targetLabel={batchDisplayLabel || "Cohort"}
            subtitle={`Enroll students directly into ${batchDisplayLabel || "this cohort"}.`}
            existingBatchEmails={existingBatchEmails}
            onSubmit={(entered) => void handleSubmitInvitations(entered)}
            onBack={() => {
              setSubmitError(null);
              setStep(1);
            }}
          />
        )}

        {step === 3 && (
          <div className="flex flex-col gap-3">
            {submitError && (
              <div className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700 dark:border-rose-900/50 dark:bg-rose-950/30 dark:text-rose-300">
                {submitError}
              </div>
            )}
            <StepReviewInvitations
              students={students}
              batchName={batchDisplayLabel}
              existingBatchEmails={existingBatchEmails}
              isSubmitting={inviteMutation.isPending}
              onSubmit={() => void handleSubmitInvitations()}
              onBack={() => setStep(2)}
            />
          </div>
        )}

        {step === 4 && (
          <StepInvitationsDispatched
            dispatchedInvites={dispatchedLinks}
            batchName={batchDisplayLabel}
            existingBatchEmails={preSubmitBatchEmails}
            onInviteMore={handleReset}
            onDone={() => {
              handleClose(false);
              if (onViewRoster) {
                onViewRoster();
              } else {
                router.push(`${INSTITUTE_STUDENTS_PATH}?tab=roster`);
              }
            }}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}
