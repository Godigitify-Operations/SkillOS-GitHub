"use client";

import { useState } from "react";
import {
  Dialog,
  DialogContent,
} from "@/components/ui/dialog";
import { useInstituteBatches } from "../../data/queries";
import { useInviteStudentsMutation } from "../../data/mutations";
import type {
  InstituteStudentTableRowDto,
  StudentInviteItemDto,
  StudentInvitationDto,
} from "@/services/institute-students-api";
import { StepSelectInstitutionBatch } from "./step-select-institution-batch";
import { StepChooseInviteMethod, type InviteMethod } from "./step-choose-invite-method";
import { StepUploadCsv } from "./step-upload-csv";
import { StepManualEmails } from "./step-manual-emails";
import { StepReviewInvitations } from "./step-review-invitations";
import { StepInvitationsDispatched } from "./step-invitations-dispatched";

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess?: () => void;
  existingStudents?: InstituteStudentTableRowDto[];
}

type WizardStep = 1 | 2 | 3 | 4 | 5;

export function OnboardInviteWizardModal({
  open,
  onOpenChange,
  onSuccess,
  existingStudents = [],
}: Props) {
  const { data: batchData, isLoading: isBatchLoading } = useInstituteBatches();
  const inviteMutation = useInviteStudentsMutation();

  const [step, setStep] = useState<WizardStep>(1);
  const [selectedBatchOverride, setSelectedBatchOverride] = useState<string | null>(null);
  const [selectedCohortIdOverride, setSelectedCohortIdOverride] = useState<string | null | undefined>(undefined);
  const [method, setMethod] = useState<InviteMethod>("csv");
  const [students, setStudents] = useState<StudentInviteItemDto[]>([]);
  const [dispatchedLinks, setDispatchedLinks] = useState<StudentInvitationDto[]>([]);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const defaultOption = batchData?.batches?.[0];
  const selectedBatch = selectedBatchOverride ?? defaultOption?.name ?? "General Pool";
  const selectedCohortId = selectedCohortIdOverride !== undefined ? (selectedCohortIdOverride ?? undefined) : (defaultOption?.id ?? undefined);

  const handleSelectBatch = (name: string, cohortId?: string) => {
    setSelectedBatchOverride(name);
    setSelectedCohortIdOverride(cohortId ?? null);
  };

  const handleReset = () => {
    setStep(1);
    setSelectedBatchOverride(null);
    setSelectedCohortIdOverride(undefined);
    setStudents([]);
    setDispatchedLinks([]);
  };

  const handleClose = (isOpen: boolean) => {
    if (!isOpen) {
      handleReset();
    }
    onOpenChange(isOpen);
  };

  const handleSubmitInvitations = async () => {
    if (students.length === 0) return;
    setSubmitError(null);

    try {
      const response = await inviteMutation.mutateAsync({
        cohortId: selectedCohortId,
        batchName: selectedBatch,
        students,
      });

      if (response.data) {
        setDispatchedLinks(response.data);
        setStep(5);
        onSuccess?.();
      }
    } catch (err: unknown) {
      console.error("Failed to send invitations", err);
      const message =
        (err as { response?: { data?: { message?: string } } })?.response?.data?.message ??
        (err instanceof Error ? err.message : null) ??
        "Failed to dispatch invitations. Please try again.";
      setSubmitError(message);
    }
  };

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="w-full sm:max-w-[540px] max-h-[90vh] overflow-y-auto rounded-[24px] border border-[#F1F5F9] bg-white p-6 shadow-[0px_0px_0px_1px_rgba(226,232,240,0.8),0px_20px_40px_-15px_rgba(67,56,202,0.12)]">
        {step === 1 && (
          <StepSelectInstitutionBatch
            batchData={batchData}
            isLoading={isBatchLoading}
            selectedBatch={selectedBatch}
            selectedCohortId={selectedCohortId}
            onSelectBatch={handleSelectBatch}
            onNext={() => setStep(2)}
            onCancel={() => handleClose(false)}
          />
        )}

        {step === 2 && (
          <StepChooseInviteMethod
            selectedMethod={method}
            onSelectMethod={setMethod}
            onNext={() => setStep(3)}
            onBack={() => setStep(1)}
          />
        )}

        {step === 3 && method === "csv" && (
          <StepUploadCsv
            onParsedStudents={(parsed) => setStudents(parsed)}
            existingStudents={existingStudents}
            onNext={() => setStep(4)}
            onBack={() => setStep(2)}
          />
        )}

        {step === 3 && method === "manual" && (
          <StepManualEmails
            onStudentsEntered={(entered) => setStudents(entered)}
            existingStudents={existingStudents}
            onNext={() => setStep(4)}
            onBack={() => setStep(2)}
          />
        )}

        {step === 4 && (
          <div className="flex flex-col gap-3">
            {submitError && (
              <div className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700">
                {submitError}
              </div>
            )}
            <StepReviewInvitations
              students={students}
              batchName={selectedBatch}
              existingStudents={existingStudents}
              isSubmitting={inviteMutation.isPending}
              onSubmit={handleSubmitInvitations}
              onBack={() => setStep(3)}
            />
          </div>
        )}

        {step === 5 && (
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
