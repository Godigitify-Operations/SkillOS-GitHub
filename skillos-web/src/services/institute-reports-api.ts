import type { Http } from "@/api/core/http";
import type { StudentPerformanceRow } from "@/features/institute-reports/data/student-performance-sample";
import { API_PATH } from "./apipath";

export function createInstituteReportsApi(http: Http) {
  return {
    studentPerformance: (signal?: AbortSignal) =>
      http.get<StudentPerformanceRow[]>(
        API_PATH.INSTITUTE_REPORTS.STUDENT_PERFORMANCE,
        undefined,
        signal,
      ),
  };
}
