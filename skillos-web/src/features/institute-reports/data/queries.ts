import { useQuery } from "@tanstack/react-query";
import { api } from "@/api/client";
import { queryKeys } from "@/lib/query/keys";

export function useStudentPerformanceReport() {
  return useQuery({
    queryKey: queryKeys.instituteReports.studentPerformance(),
    queryFn: ({ signal }) => api.instituteReports.studentPerformance(signal),
    select: (res) => res.data ?? [],
    staleTime: 60 * 1000,
  });
}
