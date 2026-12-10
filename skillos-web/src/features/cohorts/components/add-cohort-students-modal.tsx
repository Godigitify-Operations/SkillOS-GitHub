"use client";

import { useMemo, useState } from "react";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { CohortMemberStatus, type CohortMemberDto } from "@/services/cohorts-api";
import type {
  StudentInvitationDto,
  StudentInviteItemDto,
} from "@/services/institute-students-api";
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
}

type WizardStep = 1 | 2 | 3 | 4;

export function AddCohortStudentsModal({
  open,
  onOpenChange,
  cohortId,
  cohortName,
  existingMembers = [],
  onSuccess,
}: Props) {
  const [step, setStep] = useState<WizardStep>(1);
  const [method, setMethod] = useState<InviteMethod>("csv");
  const [students, setStudents] = useState<StudentInviteItemDto[]>([]);
  const [dispatchedLinks, setDispatchedLinks] = useState<StudentInvitationDto[]>([]);
  const [submitError, setSubmitError] = useState<string | null>(null);
  // Batch members as they were when the invite was sent; see StepInvitationsDispatched.
  const [preSubmitBatchEmails, setPreSubmitBatchEmails] = useState<string[]>([]);

  const existingBatchEmails = useMemo(
    () =>
      existingMembers
        .filter((m) => m.status === CohortMemberStatus.Active)
        .map((m) => m.email.trim().toLowerCase())
        .filter(Boolean),
    [existingMembers],
  );

  const inviteMutation = useInviteCohortStudentsMutation(cohortId, cohortName);

  const handleReset = () => {
    setStep(1);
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
    if (payloadStudents.length === 0) return;
    setSubmitError(null);
    setPreSubmitBatchEmails(existingBatchEmails);

    try {
      const response = await inviteMutation.mutateAsync(payloadStudents);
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

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="w-full sm:max-w-[620px] max-h-[90vh] overflow-y-auto rounded-3xl p-6 sm:p-8 bg-card text-card-foreground border border-border shadow-2xl">
        {step === 1 && (
          <StepChooseInviteMethod
            selectedMethod={method}
            onSelectMethod={setMethod}
            onNext={() => setStep(2)}
            onBack={() => handleClose(false)}
          />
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
            targetLabel={cohortName || "Cohort"}
            subtitle={`Enroll students directly into ${cohortName || "this cohort"}.`}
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
              batchName={cohortName}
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
            batchName={cohortName}
            existingBatchEmails={preSubmitBatchEmails}
            onInviteMore={handleReset}
            onDone={() => handleClose(false)}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}
