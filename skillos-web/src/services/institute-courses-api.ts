import type { Http } from "@/api/core/http";
import type { PagedResult } from "@/services/types/api-types";
import { API_PATH } from "./apipath";

export interface InstituteCourseTableRowDto {
  id: string;
  title: string;
  slug: string;
  courseCode: string;
  departmentName: string | null;
  fieldOfStudyId: number | null;
  semester: number;
  credits: number | null;
  totalModules: number;
  totalLabs: number;
  totalResources: number;
  totalAssignments: number;
  isActive: boolean;
}

export interface InstituteCoursesQueryParams {
  search?: string;
  fieldOfStudyId?: number;
  semester?: number;
  page?: number;
  pageSize?: number;
}

export interface LessonLabItemDto {
  lessonId: string;
  labId: string | null;
  labNumber: string;
  title: string;
  shortDescription?: string | null;
  type: string; // "Guided" | "Practice" | "Project"
  labContent?: string | null;
  submissionType?: string | null;
  runtimeLanguage?: string | null;
  visibility?: string | null;
  points: number;
  submittedCount: number;
  totalStudentsCount: number;
  submissionsRatio: string;
  starterFiles?: {
    id?: string;
    fileName: string;
    content?: string | null;
    isReadOnly: boolean;
    orderIndex: number;
  }[];
  attachments?: {
    id?: string;
    title: string;
    type: string;
    url: string;
    fileSizeBytes?: number | null;
    orderIndex: number;
  }[];
  testCases?: LabTestCaseDto[];
}

export interface AssignmentItemDto {
  id: string;
  title: string;
  totalPoints: number;
  dueDate: string | null;
}

export interface ResourceItemDto {
  id: string;
  title: string;
  type: string;
  url: string;
}

export interface ModuleLessonOptionDto {
  lessonId: string;
  title: string;
  lessonNumber: string;
  orderIndex: number;
  hasLab: boolean;
}

export interface ModuleContentDto {
  moduleId: string;
  title: string;
  orderIndex: number;
  totalLabs: number;
  totalPoints: number;
  labs: LessonLabItemDto[];
  assignments: AssignmentItemDto[];
  resources: ResourceItemDto[];
  lessons?: ModuleLessonOptionDto[];
}

export interface CourseContentManagerDetailDto {
  courseId: string;
  title: string;
  slug: string;
  courseCode: string;
  departmentName: string;
  semester: number;
  isActive: boolean;
  totalModules: number;
  totalLabs: number;
  totalResources: number;
  totalAssignments: number;
  courseProgressPercentage: number;
  completedModulesCount: number;
  totalSubmissions: number;
  gradedSubmissions: number;
  pendingReviewSubmissions: number;
  needsAttentionSubmissions: number;
  modules: ModuleContentDto[];
}

export interface CreateCourseLabRequest {
  courseSlug: string;
  moduleId?: string;
  lessonId?: string;
  labCode?: string;
  title: string;
  shortDescription?: string;
  category: string; // "Guided" | "Practice" | "Project"
  labContent: string;
  submissionType: string; // "Code" | "File" | "Link"
  runtimeLanguage?: string;
  totalPoints: number;
  passPoints?: number;
  maxAttempts?: number | null;
  timeLimitMinutes?: number | null;
  visibility: string; // "VisibleToStudents" | "Draft" | "Hidden"
  isScheduled: boolean;
  availableFrom?: string | null;
  availableUntil?: string | null;
  hasStarterCode: boolean;
  starterFiles: {
    fileName: string;
    content?: string;
    isReadOnly: boolean;
    orderIndex: number;
  }[];
  attachments: {
    title: string;
    type: string;
    url: string;
    fileSizeBytes?: number | null;
    orderIndex: number;
  }[];
  testCases?: LabTestCaseDto[];
}

export interface LabTestCaseDto {
  id?: string;
  title: string;
  input?: string | null;
  expectedOutput: string;
  isHidden: boolean;
  pointsWeight: number;
  orderIndex: number;
}

export interface CourseLabDetailDto {
  labId: string;
  lessonId: string;
  labCode: string;
  title: string;
  shortDescription?: string | null;
  category: string;
  labContent: string;
  submissionType: string;
  runtimeLanguage?: string;
  totalPoints: number;
  passPoints?: number;
  maxAttempts?: number | null;
  timeLimitMinutes?: number | null;
  visibility: string;
  isScheduled: boolean;
  availableFrom?: string | null;
  availableUntil?: string | null;
  hasStarterCode: boolean;
  starterFiles: {
    id?: string;
    fileName: string;
    content?: string | null;
    isReadOnly: boolean;
    orderIndex: number;
  }[];
  attachments: {
    id?: string;
    title: string;
    type: string;
    url: string;
    fileSizeBytes?: number | null;
    orderIndex: number;
  }[];
  testCases?: LabTestCaseDto[];
}

export function createInstituteCoursesApi(http: Http) {
  return {
    getTable: (params: InstituteCoursesQueryParams = {}, signal?: AbortSignal) =>
      http.get<PagedResult<InstituteCourseTableRowDto>>(
        API_PATH.INSTITUTE_COURSES.LIST,
        {
          search: params.search,
          fieldOfStudyId: params.fieldOfStudyId,
          semester: params.semester,
          page: params.page,
          pageSize: params.pageSize,
        },
        signal,
      ),

    getBySlug: (slug: string, signal?: AbortSignal) =>
      http.get<CourseContentManagerDetailDto>(
        API_PATH.INSTITUTE_COURSES.BY_SLUG.replace("{slug}", encodeURIComponent(slug)),
        undefined,
        signal,
      ),

    createLab: (slug: string, payload: CreateCourseLabRequest) =>
      http.post<CourseLabDetailDto>(
        API_PATH.INSTITUTE_COURSES.LABS.replace("{slug}", encodeURIComponent(slug)),
        payload,
      ),
  };
}

export type InstituteCoursesApi = ReturnType<typeof createInstituteCoursesApi>;

