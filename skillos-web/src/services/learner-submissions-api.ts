import type { Http } from "@/api/core/http";
import type {
  LearnerContestResult,
  SubmissionDetail,
  SubmissionsOverview,
} from "./types/learner-submissions";
import { API_PATH } from "./apipath";

export interface SubmissionUploadUrlResponse {
  uploadUrl: string;
  blobKey: string;
  expiresAtUtc: string;
}

export interface SubmissionUploadedFileResponse {
  blobKey: string;
  fileName: string;
  fileSizeBytes: number;
  contentType: string;
}

export interface SubmitAssignmentPayload {
  blobKey?: string | null;
  fileName?: string | null;
  fileSizeBytes?: number | null;
  contentType?: string | null;
  externalUrl?: string | null;
  academicIntegrityDeclared: boolean;
}

export interface SubmitLabPayload {
  language?: string | null;
  sourceCode?: string | null;
  blobKey?: string | null;
  fileName?: string | null;
  fileSizeBytes?: number | null;
  contentType?: string | null;
  externalUrl?: string | null;
  academicIntegrityDeclared: boolean;
}

export interface RunLabSamplePayload {
  language?: string | null;
  sourceCode: string;
}

export interface RunLabSampleCaseResult {
  testCaseId: string;
  title: string;
  passed: boolean;
  verdict: string;
  runtimeMs: number;
  input?: string | null;
  expectedOutput: string;
  actualOutput: string;
  errorOutput?: string | null;
}

export interface RunLabSampleResult {
  verdict: string;
  passedCount: number;
  totalCount: number;
  maxRuntimeMs: number;
  cases: RunLabSampleCaseResult[];
}

export function createLearnerSubmissionsApi(http: Http) {
  return {
    overview: (signal?: AbortSignal) =>
      http.get<SubmissionsOverview>(API_PATH.LEARNER_SUBMISSIONS.OVERVIEW, undefined, signal),
    detail: (id: string, signal?: AbortSignal) =>
      http.getById<SubmissionDetail>(API_PATH.LEARNER_SUBMISSIONS.DETAIL, id, undefined, signal),
    contestResult: (contestId: string, signal?: AbortSignal) =>
      http.getById<LearnerContestResult>(API_PATH.LEARNER_SUBMISSIONS.CONTEST_RESULT, contestId, undefined, signal),
    requestUploadUrl: (id: string, fileName: string, fileSizeBytes: number) =>
      http.post<SubmissionUploadUrlResponse>(
        API_PATH.LEARNER_SUBMISSIONS.UPLOAD_URL.replace("{id}", id),
        { fileName, fileSizeBytes },
      ),
    uploadFile: (id: string, file: File) => {
      const form = new FormData();
      form.append("file", file);
      return http.postForm<SubmissionUploadedFileResponse>(
        API_PATH.LEARNER_SUBMISSIONS.UPLOAD_FILE.replace("{id}", id),
        form,
      );
    },
    submitAssignment: (id: string, payload: SubmitAssignmentPayload) =>
      http.post<SubmissionDetail>(
        API_PATH.LEARNER_SUBMISSIONS.SUBMIT_ASSIGNMENT.replace("{id}", id),
        payload,
      ),
    submitLab: (id: string, payload: SubmitLabPayload) =>
      http.post<SubmissionDetail>(
        API_PATH.LEARNER_SUBMISSIONS.SUBMIT_LAB.replace("{id}", id),
        payload,
      ),
    runLabSample: (id: string, payload: RunLabSamplePayload) =>
      http.post<RunLabSampleResult>(
        API_PATH.LEARNER_SUBMISSIONS.RUN_LAB_SAMPLE.replace("{id}", id),
        payload,
      ),
    downloadAttempt: (workItemId: string, attemptId: string) =>
      http.get<{ url: string }>(
        API_PATH.LEARNER_SUBMISSIONS.DOWNLOAD_ATTEMPT
          .replace("{id}", workItemId)
          .replace("{attemptId}", attemptId),
      ),
    downloadBriefFile: (workItemId: string, fileId: string) =>
      http.get<{ url: string }>(
        API_PATH.LEARNER_SUBMISSIONS.DOWNLOAD_BRIEF_FILE
          .replace("{id}", workItemId)
          .replace("{fileId}", fileId),
      ),
  };
}
