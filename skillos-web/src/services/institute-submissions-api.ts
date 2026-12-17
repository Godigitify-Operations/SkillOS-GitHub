import type { Http } from "@/api/core/http";
import type { PagedResult } from "./types/api-types";
import type {
  GetInstituteSubmissionFiltersParams,
  GetInstituteSubmissionsParams,
  GetInstituteSubmissionsSummaryParams,
  GetNextInstituteSubmissionParams,
  GradeSubmissionPayload,
  InstituteNextSubmissionDto,
  InstituteSubmissionDetailDto,
  InstituteSubmissionDownloadDto,
  InstituteSubmissionFilterOptionDto,
  InstituteSubmissionRowDto,
  InstituteSubmissionSource,
  InstituteSubmissionSummaryDto,
} from "./types/institute-submissions";
import { API_PATH } from "./apipath";

function toQueryParams(params?: object): Record<string, string | number | boolean> | undefined {
  if (!params) return undefined;
  const result: Record<string, string | number | boolean> = {};
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && value !== "") {
      result[key] = value as string | number | boolean;
    }
  }
  return result;
}

export function createInstituteSubmissionsApi(http: Http) {
  return {
    list: (params?: GetInstituteSubmissionsParams, signal?: AbortSignal) =>
      http.get<PagedResult<InstituteSubmissionRowDto>>(
        API_PATH.INSTITUTE_SUBMISSIONS.LIST,
        toQueryParams(params),
        signal,
      ),

    summary: (params?: GetInstituteSubmissionsSummaryParams, signal?: AbortSignal) =>
      http.get<InstituteSubmissionSummaryDto>(
        API_PATH.INSTITUTE_SUBMISSIONS.SUMMARY,
        toQueryParams(params),
        signal,
      ),

    filters: (params: GetInstituteSubmissionFiltersParams, signal?: AbortSignal) =>
      http.get<PagedResult<InstituteSubmissionFilterOptionDto>>(
        API_PATH.INSTITUTE_SUBMISSIONS.FILTERS,
        toQueryParams(params),
        signal,
      ),

    next: (params?: GetNextInstituteSubmissionParams, signal?: AbortSignal) =>
      http.get<InstituteNextSubmissionDto>(
        API_PATH.INSTITUTE_SUBMISSIONS.NEXT,
        toQueryParams(params),
        signal,
      ),

    detail: (submissionId: string, source: InstituteSubmissionSource = "LearnerWork", signal?: AbortSignal) =>
      http.get<InstituteSubmissionDetailDto>(
        API_PATH.INSTITUTE_SUBMISSIONS.DETAIL.replace("{submissionId}", submissionId),
        { source },
        signal,
      ),

    grade: (submissionId: string, payload: GradeSubmissionPayload) =>
      http.put<InstituteSubmissionDetailDto>(
        API_PATH.INSTITUTE_SUBMISSIONS.GRADE.replace("{submissionId}", submissionId),
        payload,
      ),

    downloadAttempt: (submissionId: string, attemptId: string, source: InstituteSubmissionSource = "LearnerWork") =>
      http.get<InstituteSubmissionDownloadDto>(
        API_PATH.INSTITUTE_SUBMISSIONS.DOWNLOAD_ATTEMPT
          .replace("{submissionId}", submissionId)
          .replace("{attemptId}", attemptId),
        { source },
      ),

    downloadBriefFile: (submissionId: string, fileId: string, source: InstituteSubmissionSource = "LearnerWork") =>
      http.get<InstituteSubmissionDownloadDto>(
        API_PATH.INSTITUTE_SUBMISSIONS.DOWNLOAD_BRIEF_FILE
          .replace("{submissionId}", submissionId)
          .replace("{fileId}", fileId),
        { source },
      ),
  };
}
