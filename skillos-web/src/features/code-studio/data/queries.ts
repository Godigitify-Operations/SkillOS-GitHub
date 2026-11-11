"use client";

import { useQuery } from "@tanstack/react-query";
import {
  MOCK_ASSIGNMENTS,
  MOCK_COURSES,
  MOCK_PERFORMANCE,
  MOCK_RECENT_ACTIVITY,
} from "./mock-code-studio";
import type {
  Assignment,
  CurrentCourse,
  PerformanceStats,
  RecentActivity,
} from "../types/code-studio";

export interface CodeStudioDashboardData {
  assignments: Assignment[];
  courses: CurrentCourse[];
  performance: PerformanceStats;
  recentActivity: RecentActivity[];
}

export function useCodeStudioDashboard() {
  return useQuery<CodeStudioDashboardData>({
    queryKey: ["code-studio", "dashboard"],
    queryFn: async () => {
      return {
        assignments: MOCK_ASSIGNMENTS,
        courses: MOCK_COURSES,
        performance: MOCK_PERFORMANCE,
        recentActivity: MOCK_RECENT_ACTIVITY,
      };
    },
    staleTime: 5 * 60_000,
  });
}
