"use client";

import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { api } from "@/api/client";
import { queryKeys } from "@/lib/query/keys";
import type {
  StudentInvitationDto,
  StudentInviteItemDto,
} from "@/services/institute-students-api";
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
  onSuccess?: () => void;
}

type WizardStep = 1 | 2 | 3 | 4;

export function AddCohortStudentsModal({
  open,
  onOpenChange,
  cohortId,
  cohortName,
  onSuccess,
}: Props) {
  const queryClient = useQueryClient();
  const [step, setStep] = useState<WizardStep>(1);
  const [method, setMethod] = useState<InviteMethod>("csv");
  const [students, setStudents] = useState<StudentInviteItemDto[]>([]);
  const [dispatchedLinks, setDispatchedLinks] = useState<StudentInvitationDto[]>([]);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const inviteMutation = useMutation({
    mutationFn: (items: StudentInviteItemDto[]) =>
      api.instituteStudents.inviteStudents({
        cohortId,
        batchName: cohortName,
        students: items,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.cohorts.all() });
      queryClient.invalidateQueries({ queryKey: queryKeys.cohorts.detail(cohortId) });
      queryClient.invalidateQueries({ queryKey: queryKeys.cohorts.members(cohortId) });
    },
  });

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

  const handleSubmitInvitations = async () => {
    if (students.length === 0) return;
    setSubmitError(null);

    try {
      const response = await inviteMutation.mutateAsync(students);
      if (response.data) {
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
      <DialogContent className="w-full sm:max-w-[620px] max-h-[90vh] overflow-y-auto rounded-3xl p-6 sm:p-8 bg-white border border-slate-200/90 shadow-2xl">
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
            onStudentsEntered={(entered) => setStudents(entered)}
            onNext={() => setStep(3)}
            onBack={() => setStep(1)}
          />
        )}

        {step === 3 && (
          <div className="flex flex-col gap-3">
            {submitError && (
              <div className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700">
                {submitError}
              </div>
            )}
            <StepReviewInvitations
              students={students}
              batchName={cohortName}
              isSubmitting={inviteMutation.isPending}
              onSubmit={handleSubmitInvitations}
              onBack={() => setStep(2)}
            />
          </div>
        )}

        {step === 4 && (
          <StepInvitationsDispatched
            dispatchedInvites={dispatchedLinks}
            onInviteMore={handleReset}
            onDone={() => handleClose(false)}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}
