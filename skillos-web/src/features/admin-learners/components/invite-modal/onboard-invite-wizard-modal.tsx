"use client";

import { useState } from "react";
import {
  Dialog,
  DialogContent,
} from "@/components/ui/dialog";
import { useAdminLearnerBatches } from "../../data/queries";
import { useInviteAdminLearnersMutation } from "../../data/mutations";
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
  const [selectedUniversityId, setSelectedUniversityId] = useState<string | undefined>(undefined);
  const { data: batchData, isLoading: isBatchLoading } = useAdminLearnerBatches(selectedUniversityId);
  const inviteMutation = useInviteAdminLearnersMutation();

  const [step, setStep] = useState<WizardStep>(1);
  const [selectedBatchOverride, setSelectedBatchOverride] = useState<string | null>(null);
  const [selectedCohortIdOverride, setSelectedCohortIdOverride] = useState<string | null | undefined>(undefined);
  const [selectedSemesterOverride, setSelectedSemesterOverride] = useState<number | null | undefined>(undefined);
  const [method, setMethod] = useState<InviteMethod>("csv");
  const [students, setStudents] = useState<StudentInviteItemDto[]>([]);
  const [dispatchedLinks, setDispatchedLinks] = useState<StudentInvitationDto[]>([]);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const hasUniversitySelector = Array.isArray(batchData?.universities);
  const needsInstituteFirst = hasUniversitySelector && !selectedUniversityId;
  const scopedBatchData = batchData && needsInstituteFirst
    ? { ...batchData, batches: [] }
    : batchData;

  const defaultOption = needsInstituteFirst ? undefined : batchData?.batches?.[0];
  const selectedBatch = needsInstituteFirst ? "" : (selectedBatchOverride ?? defaultOption?.name ?? "");
  const selectedCohortId = needsInstituteFirst
    ? undefined
    : (selectedCohortIdOverride !== undefined ? (selectedCohortIdOverride ?? undefined) : (defaultOption?.id ?? undefined));
  const selectedBatchOption = needsInstituteFirst
    ? undefined
    : batchData?.batches?.find(
        (b) => (selectedCohortId && b.id === selectedCohortId) || b.name === selectedBatch,
      );
  const availableSemesters = needsInstituteFirst
    ? []
    : Array.from(
        new Set([
          ...(selectedBatchOption?.semesters ?? []),
          ...(selectedBatchOption?.currentSemester ? [selectedBatchOption.currentSemester] : []),
        ]),
      ).sort((a, b) => a - b);
  const defaultSemester =
    selectedBatchOption?.currentSemester && availableSemesters.includes(selectedBatchOption.currentSemester)
      ? selectedBatchOption.currentSemester
      : availableSemesters[0];
  const selectedSemester = needsInstituteFirst
    ? undefined
    : (selectedSemesterOverride !== undefined ? (selectedSemesterOverride ?? undefined) : defaultSemester);

  const handleSelectUniversity = (universityId: string) => {
    setSelectedUniversityId(universityId);
    setSelectedBatchOverride(null);
    setSelectedCohortIdOverride(undefined);
    setSelectedSemesterOverride(undefined);
  };

  const handleSelectBatch = (name: string, cohortId?: string) => {
    setSelectedBatchOverride(name);
    setSelectedCohortIdOverride(cohortId ?? null);
    setSelectedSemesterOverride(undefined);
  };

  const handleSelectSemester = (semester?: number) => {
    setSelectedSemesterOverride(semester ?? null);
  };

  const handleReset = () => {
    setStep(1);
    setSelectedUniversityId(undefined);
    setSelectedBatchOverride(null);
    setSelectedCohortIdOverride(undefined);
    setSelectedSemesterOverride(undefined);
    setStudents([]);
    setDispatchedLinks([]);
    setSubmitError(null);
  };

  const handleClose = (isOpen: boolean) => {
    if (!isOpen) {
      handleReset();
    }
    onOpenChange(isOpen);
  };

  const handleSubmitInvitations = async (studentsOverride?: StudentInviteItemDto[]) => {
    const payloadStudents = studentsOverride ?? students;
    if (payloadStudents.length === 0 || !selectedUniversityId) return;
    setSubmitError(null);

    try {
      const payload = {
        universityId: selectedUniversityId,
        cohortId: selectedCohortId,
        batchName: selectedBatch,
        programmeId: selectedBatchOption?.programmeId ?? undefined,
        semester: selectedSemester ?? null,
        students: payloadStudents,
      };
      const response = await inviteMutation.mutateAsync(payload);

      if (response.data) {
        setStudents(payloadStudents);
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
      <DialogContent className="w-full sm:max-w-[512px] max-h-[90vh] overflow-y-auto rounded-[14px] p-6 sm:p-9 bg-card text-card-foreground border border-border shadow-2xl">
        {step === 1 && (
          <StepSelectInstitutionBatch
            batchData={scopedBatchData}
            isLoading={isBatchLoading}
            selectedUniversityId={selectedUniversityId}
            onSelectUniversity={handleSelectUniversity}
            selectedBatch={selectedBatch}
            selectedCohortId={selectedCohortId}
            onSelectBatch={handleSelectBatch}
            selectedSemester={selectedSemester}
            availableSemesters={availableSemesters}
            onSelectSemester={handleSelectSemester}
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
            isSubmitting={inviteMutation.isPending}
            submitError={submitError}
            targetLabel={selectedCohortId && selectedBatch ? selectedBatch : "Institution"}
            onSubmit={(entered) => void handleSubmitInvitations(entered)}
            onBack={() => {
              setSubmitError(null);
              setStep(2);
            }}
          />
        )}

        {step === 4 && (
          <div className="flex flex-col gap-3">
            {submitError && (
              <div className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700 dark:border-rose-900/50 dark:bg-rose-950/30 dark:text-rose-300">
                {submitError}
              </div>
            )}
            <StepReviewInvitations
              students={students}
              batchName={selectedBatch}
              universityId={selectedUniversityId}
              existingStudents={existingStudents}
              isSubmitting={inviteMutation.isPending}
              onSubmit={() => void handleSubmitInvitations()}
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
