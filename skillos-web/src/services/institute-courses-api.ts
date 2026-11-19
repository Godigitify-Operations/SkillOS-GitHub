import type { Http } from "@/api/core/http";
import type { PathWithId } from "@/api/core/transport";
import type { PagedResult } from "@/services/types/api-types";
import type {
  AttachmentType,
  ContentVisibility,
  LabCategory,
  LabRuntimeLanguage,
  LabSubmissionType,
} from "@/services/types/enums";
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

export interface DepartmentOptionDto {
  id: number;
  name: string;
}

export interface LabStarterFileDto {
  id?: string | null;
  fileName: string;
  content?: string | null;
  isReadOnly: boolean;
  orderIndex: number;
}

export interface LabAttachmentDto {
  id?: string | null;
  title: string;
  type: AttachmentType;
  url: string;
  fileSizeBytes?: number | null;
  orderIndex: number;
}

export interface LabTestCaseDto {
  id?: string | null;
  title: string;
  input?: string | null;
  expectedOutput: string;
  isHidden: boolean;
  pointsWeight: number;
  orderIndex: number;
}

export interface LessonLabItemDto {
  lessonId: string;
  labId: string | null;
  labNumber: string;
  title: string;
  shortDescription?: string | null;
  /** Display label — the lab category's name, or the lesson type when there is no lab. */
  type: string;
  labContent?: string | null;
  /** Typed lab values; null when the lesson has no lab. */
  category: LabCategory | null;
  submissionType: LabSubmissionType | null;
  runtimeLanguage: LabRuntimeLanguage | null;
  visibility: ContentVisibility | null;
  points: number;
  passPoints: number | null;
  maxAttempts: number | null;
  timeLimitMinutes: number | null;
  availableFrom: string | null;
  availableUntil: string | null;
  submittedCount: number;
  totalStudentsCount: number;
  starterFiles: LabStarterFileDto[];
  attachments: LabAttachmentDto[];
  testCases: LabTestCaseDto[];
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
  lessons: ModuleLessonOptionDto[];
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

/**
 * Mirrors `CourseLabPayload` (SkillOS.Api/Features/InstituteCourses/Commands). The child lists replace
 * what the lab holds; send `null` (or omit) to leave one unchanged on update.
 */
export interface CourseLabPayload {
  courseSlug: string;
  labCode: string;
  title: string;
  shortDescription: string | null;
  category: LabCategory;
  labContent: string;
  submissionType: LabSubmissionType;
  runtimeLanguage: LabRuntimeLanguage;
  totalPoints: number;
  passPoints: number;
  maxAttempts: number | null;
  timeLimitMinutes: number | null;
  visibility: ContentVisibility;
  availableFrom: string | null;
  availableUntil: string | null;
  starterFiles?: LabStarterFileDto[] | null;
  attachments?: LabAttachmentDto[] | null;
  testCases?: LabTestCaseDto[] | null;
}

/** `lessonId` omitted creates a new lesson for the lab in `moduleId` (or the first module). */
export interface CreateCourseLabRequest extends CourseLabPayload {
  moduleId?: string;
  lessonId?: string;
}

export type UpdateCourseLabRequest = CourseLabPayload;

export interface CourseLabDetailDto {
  labId: string;
  lessonId: string;
  labCode: string;
  title: string;
  shortDescription: string | null;
  category: LabCategory;
  labContent: string;
  submissionType: LabSubmissionType;
  runtimeLanguage: LabRuntimeLanguage;
  totalPoints: number;
  passPoints: number;
  maxAttempts: number | null;
  timeLimitMinutes: number | null;
  visibility: ContentVisibility;
  isScheduled: boolean;
  availableFrom: string | null;
  availableUntil: string | null;
  hasStarterCode: boolean;
  starterFiles: LabStarterFileDto[];
  attachments: LabAttachmentDto[];
  testCases: LabTestCaseDto[];
}

function bySlug(path: string, slug: string): string {
  return path.replace("{slug}", encodeURIComponent(slug));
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

    getDepartments: (signal?: AbortSignal) =>
      http.get<DepartmentOptionDto[]>(API_PATH.INSTITUTE_COURSES.DEPARTMENTS, undefined, signal),

    getBySlug: (slug: string, signal?: AbortSignal) =>
      http.get<CourseContentManagerDetailDto>(
        bySlug(API_PATH.INSTITUTE_COURSES.BY_SLUG, slug),
        undefined,
        signal,
      ),

    createLab: (slug: string, payload: CreateCourseLabRequest) =>
      http.post<CourseLabDetailDto>(bySlug(API_PATH.INSTITUTE_COURSES.LABS, slug), payload),

    updateLab: (slug: string, labId: string, payload: UpdateCourseLabRequest) =>
      http.put(
        // Still carries `{id}` after the slug is filled in — `put` substitutes the lab id.
        bySlug(API_PATH.INSTITUTE_COURSES.LAB_BY_ID, slug) as PathWithId,
        labId,
        payload,
      ),
  };
}

export type InstituteCoursesApi = ReturnType<typeof createInstituteCoursesApi>;
