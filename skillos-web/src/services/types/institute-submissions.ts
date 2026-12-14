export type InstituteSubmissionStatus = "Submitted" | "Graded";
export type InstituteSubmissionWorkItemType = "Lab" | "Assignment";
export type InstituteSubmissionAttemptKind = "Code" | "File" | "Link" | "FileAndLink";
export type InstituteSubmissionReviewAction = "Graded";
export type InstituteSubmissionSortDirection = "desc" | "asc";

export type InstituteSubmissionDisplayStatus = "Needs grading" | "Graded";

export function formatSubmissionStatusLabel(
  status: InstituteSubmissionStatus | string,
): InstituteSubmissionDisplayStatus {
  switch (status) {
    case "Graded":
      return "Graded";
    case "Submitted":
    default:
      return "Needs grading";
  }
}

export interface InstituteSubmissionRowDto {
  submissionId: string;
  learnerId: string;
  learnerName: string;
  learnerEmail: string;
  cohortId: string | null;
  programmeCourseId: string;
  courseCode: string;
  courseTitle: string;
  batchName: string;
  semester: number;
  workItemId: string;
  workItemCode: string;
  workItemTitle: string;
  workItemType: InstituteSubmissionWorkItemType;
  status: InstituteSubmissionStatus;
  attemptCount: number;
  countedAttemptId: string | null;
  isLate: boolean;
  lastSubmittedAt: string | null;
  score: number | null;
  maxPoints: number;
  gradedAt: string | null;
  gradedByName: string | null;
}

export interface InstituteSubmissionSummaryDto {
  total: number;
  needsGrading: number;
  graded: number;
  labs: number;
  assignments: number;
}

export interface InstituteSubmissionFilterOptionDto {
  id: string;
  label: string;
}

export interface InstituteNextSubmissionDto {
  submissionId: string | null;
}

export interface InstituteSubmissionBriefFileDto {
  id: string;
  name: string;
  isExternal: boolean;
}

export interface InstituteSubmissionBriefDto {
  title: string;
  content: string;
  contentFormat: string;
  dueAt: string | null;
  files: InstituteSubmissionBriefFileDto[];
}

export interface InstituteSubmissionReviewerDto {
  userId: string | null;
  name: string;
  reviewedAt: string;
}

export interface InstituteSubmissionCapabilitiesDto {
  canGrade: boolean;
}

export interface InstituteSubmissionReviewHistoryDto {
  id: string;
  attemptId: string | null;
  action: InstituteSubmissionReviewAction;
  score: number | null;
  maxPoints: number;
  feedbackText: string | null;
  reviewerName: string | null;
  reviewedAt: string;
  isLegacyOrigin: boolean;
}

export interface InstituteSubmissionTestResultDto {
  name: string;
  passed: boolean;
  verdict: string | null;
  runtimeMs: number | null;
  isHidden: boolean;
  details: string | null;
}

export interface InstituteSubmissionAttemptDto {
  attemptId: string;
  attemptNumber: number;
  kind: InstituteSubmissionAttemptKind;
  submittedAt: string;
  isLate: boolean;
  fileName: string | null;
  fileSizeBytes: number | null;
  contentType: string | null;
  downloadUrl: string | null;
  externalUrl: string | null;
  language: string | null;
  sourceCode: string | null;
  testsPassed: number | null;
  testsTotal: number | null;
  autoScore: number | null;
  executionTimeMs: number | null;
  testResults: InstituteSubmissionTestResultDto[] | null;
  isCountedForGrade: boolean;
}

export interface InstituteSubmissionDetailDto {
  summary: InstituteSubmissionRowDto;
  version: string;
  countedAttemptId: string;
  reviewedAttemptId: string | null;
  feedbackText: string | null;
  brief: InstituteSubmissionBriefDto;
  reviewer: InstituteSubmissionReviewerDto | null;
  capabilities: InstituteSubmissionCapabilitiesDto;
  reviewHistory: InstituteSubmissionReviewHistoryDto[];
  attempts: InstituteSubmissionAttemptDto[];
}

export interface InstituteSubmissionDownloadDto {
  url: string;
  expiresAtUtc: string | null;
}

export interface GetInstituteSubmissionsParams {
  cohortId?: string;
  programmeCourseId?: string;
  status?: InstituteSubmissionStatus;
  workItemType?: InstituteSubmissionWorkItemType;
  search?: string;
  studentSearch?: string;
  workItemSearch?: string;
  submittedFrom?: string;
  submittedTo?: string;
  sortBy?: "lastSubmittedAt";
  sortDirection?: InstituteSubmissionSortDirection;
  page?: number;
  pageSize?: number;
}

export interface GetInstituteSubmissionsSummaryParams {
  cohortId?: string;
  programmeCourseId?: string;
  search?: string;
}

export interface GetInstituteSubmissionFiltersParams {
  kind: "cohort" | "programmeCourse";
  search?: string;
  cohortId?: string;
  page?: number;
  pageSize?: number;
}

export interface GetNextInstituteSubmissionParams {
  cohortId?: string;
  programmeCourseId?: string;
  workItemType?: InstituteSubmissionWorkItemType;
  search?: string;
  studentSearch?: string;
  workItemSearch?: string;
  submittedFrom?: string;
  submittedTo?: string;
  sortBy?: "lastSubmittedAt";
  sortDirection?: InstituteSubmissionSortDirection;
  excludeSubmissionId?: string;
}

export interface GradeSubmissionPayload {
  attemptId: string;
  expectedVersion: string;
  score: number;
  feedbackText: string | null;
}
