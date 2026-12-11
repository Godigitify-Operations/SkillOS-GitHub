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

export const MAX_COURSE_MEDIA_SIZE_BYTES = 1024 * 1024 * 1024; // 1 GB
export const ALLOWED_RESOURCE_FILE_EXTENSIONS = [
  ".pdf", ".doc", ".docx", ".ppt", ".pptx", ".txt", ".zip",
  ".mp4", ".webm", ".mov", ".mkv", ".png", ".jpg", ".jpeg"
];
export const ALLOWED_LECTURE_VIDEO_EXTENSIONS = [
  ".mp4", ".webm", ".mov", ".mkv"
];

export interface InstituteCourseTableRowDto {
  id: string;
  programmeCourseId?: string | null;
  title: string;
  slug: string;
  courseCode: string;
  departmentName: string | null;
  universityName?: string | null;
  isSkillOsCourse?: boolean;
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
  universityId?: string;
  semester?: number;
  courseType?: "all" | "skillos" | "university";
  sortBy?: string;
  sortDirection?: "asc" | "desc";
  page?: number;
  pageSize?: number;
}

export interface DepartmentOptionDto {
  id: number;
  name: string;
}

export interface CourseMetadataDto {
  categories: { id: number; name: string }[];
  difficulties: { id: number; name: string }[];
  languages?: { id: number; name: string }[];
  instructors?: { id: string; name: string; title: string }[];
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
  moduleId: string;
  lessonId?: string | null;
  lessonTitle?: string | null;
  assignmentCode: string;
  title: string;
  description: string | null;
  totalPoints: number;
  dueDate: string | null;
  dueDateIso: string | null;
  visibility: ContentVisibility;
  orderIndex: number;
  submittedCount: number;
  totalStudentsCount: number;
}

export interface ResourceItemDto {
  id: string;
  lectureId?: string | null;
  lectureTitle?: string | null;
  moduleId?: string | null;
  moduleTitle?: string | null;
  title: string;
  type: string;
  url: string;
  downloadUrl?: string | null;
  fileSizeBytes?: number | null;
  orderIndex?: number;
}

export interface CreateCourseResourceRequest {
  moduleId: string;
  lectureId?: string | null;
  title: string;
  resourceType: AttachmentType;
  resourceUrl: string;
  fileSizeBytes?: number | null;
  orderIndex?: number;
}

export type UpdateCourseResourceRequest = CreateCourseResourceRequest;

export interface CourseResourceDetailDto {
  id: string;
  lectureId?: string | null;
  lectureTitle?: string | null;
  moduleId: string;
  moduleTitle: string;
  title: string;
  resourceType: string;
  resourceUrl: string;
  fileSizeBytes?: number | null;
  orderIndex: number;
}

export interface ModuleLectureOptionDto {
  lectureId: string;
  lessonId?: string;
  title: string;
  lectureNumber: string;
  lessonNumber?: string;
  orderIndex: number;
  durationFormatted?: string;
  videoBlob?: string | null;
  isFreePreview?: boolean;
  hasLab: boolean;
}

export type ModuleLessonOptionDto = ModuleLectureOptionDto;

export interface ModuleContentDto {
  moduleId: string;
  title: string;
  orderIndex: number;
  totalLabs: number;
  totalPoints: number;
  labs: LessonLabItemDto[];
  assignments: AssignmentItemDto[];
  resources: ResourceItemDto[];
  lectures?: ModuleLectureOptionDto[];
  lessons: ModuleLessonOptionDto[];
}

export interface InstituteCourseDetailDto {
  courseId: string;
  title: string;
  slug: string;
  courseCode: string;
  departmentId?: number;
  departmentName: string;
  cohortId?: string | null;
  cohortName?: string | null;
  semester: number;
  credits?: number;
  subtitle?: string | null;
  category?: number;
  difficultyLevel?: number;
  durationWeeks?: number;
  totalHours?: number;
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
  runtimeLanguage: LabRuntimeLanguage | null;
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
  lectureId?: string | null;
}

/** `lessonId` omitted creates a new lesson for the lab in `moduleId` (or the first module). */
export interface CreateCourseLabRequest extends CourseLabPayload {
  moduleId?: string;
  lessonId?: string;
}

export type UpdateCourseLabRequest = CourseLabPayload;

export interface CourseLabDetailDto {
  labId: string;
  moduleId?: string;
  lectureId?: string | null;
  lessonId?: string;
  labCode: string;
  title: string;
  shortDescription: string | null;
  category: LabCategory;
  labContent: string;
  submissionType: LabSubmissionType;
  runtimeLanguage: LabRuntimeLanguage | null;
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

export interface CourseAssignmentPayload {
  courseSlug: string;
  assignmentCode: string;
  title: string;
  description: string | null;
  totalPoints: number;
  dueDate: string | null;
  visibility: ContentVisibility;
  moduleId?: string;
  lectureId?: string | null;
}

export interface CreateCourseAssignmentRequest extends CourseAssignmentPayload {
  moduleId?: string;
  lessonId?: string;
}

export type UpdateCourseAssignmentRequest = CourseAssignmentPayload & {
  lessonId?: string;
};

export interface CourseAssignmentDetailDto {
  assignmentId: string;
  moduleId: string | null;
  moduleTitle: string | null;
  lectureId?: string | null;
  lectureTitle?: string | null;
  lessonId?: string | null;
  lessonTitle?: string | null;
  assignmentCode: string;
  title: string;
  description: string | null;
  totalPoints: number;
  dueDate: string | null;
  visibility: ContentVisibility;
  orderIndex: number;
}

export interface UploadMediaResponse {
  blobKey: string;
  url: string;
  fileName: string;
  contentType: string;
  fileSizeBytes: number;
}

export interface RequestMediaUploadUrlResponse {
  uploadUrl: string;
  blobKey: string;
  contentType: string;
  expiresAt: string;
}

export interface CreateLectureItemDto {
  title: string;
  lectureNumber?: string | null;
  lessonNumber?: string | null;
  type?: string | null;
  durationMinutes?: number | null;
  durationFormatted?: string | null;
  summary?: string | null;
  videoBlob?: string | null;
  orderIndex: number;
}

export type CreateLessonItemDto = CreateLectureItemDto;

export interface CreateInstituteCourseRequest {
  title: string;
  courseCode: string;
  departmentId: number;
  cohortId?: string;
  semester: number;
  credits: number;
  subtitle?: string;
  category?: number;
  difficultyLevel?: number;
  durationWeeks?: number;
  totalHours?: number;
  initialModuleName?: string;
  isSkillOsCourse?: boolean;
}

export interface UpdateInstituteCourseRequest {
  title: string;
  courseCode: string;
  departmentId: number;
  cohortId?: string | null;
  semester: number;
  credits: number;
  subtitle?: string;
  category?: number;
  difficultyLevel?: number;
  durationWeeks?: number;
  totalHours?: number;
  isSkillOsCourse?: boolean;
}

export interface CreatedInstituteCourseDto {
  courseId: string;
  title: string;
  slug: string;
  courseCode: string;
  departmentId: number;
  departmentName: string;
  cohortId?: string | null;
  cohortName?: string | null;
  semester: number;
  credits: number;
}

export interface CreateCourseModuleRequest {
  title: string;
  summary?: string | null;
  orderIndex?: number | null;
  lectures?: CreateLectureItemDto[] | null;
  lessons?: CreateLectureItemDto[] | null;
}

export interface CreateCourseLectureRequest {
  moduleId: string;
  title: string;
  lectureNumber?: string | null;
  durationFormatted?: string | null;
  videoBlob?: string | null;
  isFreePreview?: boolean;
  orderIndex?: number | null;
}

export interface CreatedLectureDto {
  lectureId: string;
  lectureNumber: string;
  title: string;
  durationFormatted: string;
  videoBlob: string | null;
  isFreePreview: boolean;
  orderIndex: number;
}

export interface UpdateCourseLectureRequest {
  title?: string;
  lectureNumber?: string;
  durationFormatted?: string;
  videoBlob?: string | null;
  isFreePreview?: boolean;
}

export interface CourseModuleLectureDetailDto {
  id?: string;
  lectureId?: string;
  lessonId?: string;
  title: string;
  lectureNumber?: string | null;
  lessonNumber?: string | null;
  type?: string | null;
  durationMinutes?: number | null;
  durationFormatted?: string | null;
  summary?: string | null;
  videoBlob?: string | null;
  orderIndex: number;
}

export type CourseModuleLessonDetailDto = CourseModuleLectureDetailDto;

export interface CourseModuleDetailDto {
  id?: string;
  moduleId?: string;
  title: string;
  summary?: string | null;
  orderIndex: number;
  lectures?: CourseModuleLectureDetailDto[];
  lessons?: CourseModuleLessonDetailDto[];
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
          universityId: params.universityId,
          semester: params.semester,
          courseType: params.courseType,
          sortBy: params.sortBy,
          sortDirection: params.sortDirection,
          page: params.page,
          pageSize: params.pageSize,
        },
        signal,
      ),

    getDepartments: (signal?: AbortSignal) =>
      http.get<DepartmentOptionDto[]>(API_PATH.INSTITUTE_COURSES.DEPARTMENTS, undefined, signal),

    getMetadata: (signal?: AbortSignal) =>
      http.get<CourseMetadataDto>(API_PATH.INSTITUTE_COURSES.META, undefined, signal),

    getBySlug: (slug: string, signal?: AbortSignal) =>
      http.get<InstituteCourseDetailDto>(
        bySlug(API_PATH.INSTITUTE_COURSES.BY_SLUG, slug),
        undefined,
        signal,
      ),

    createModule: (slug: string, payload: CreateCourseModuleRequest) =>
      http.post<CourseModuleDetailDto>(bySlug(API_PATH.INSTITUTE_COURSES.MODULES, slug), payload),

    uploadMedia: async (file: File, options?: { isPublic?: boolean }) => {
      if (options?.isPublic) {
        const formData = new FormData();
        formData.append("file", file);
        return http.postForm<UploadMediaResponse>(
          `${API_PATH.INSTITUTE_COURSES.MEDIA_UPLOAD}?isPublic=true`,
          formData,
        );
      }

      const sasRes = await http.post<RequestMediaUploadUrlResponse>(
        API_PATH.INSTITUTE_COURSES.MEDIA_UPLOAD_URL,
        { fileName: file.name, fileSizeBytes: file.size },
      );

      const { uploadUrl, blobKey, contentType } = sasRes.data;
      const putRes = await fetch(uploadUrl, {
        method: "PUT",
        headers: {
          "x-ms-blob-type": "BlockBlob",
          "Content-Type": contentType,
        },
        body: file,
      });

      if (!putRes.ok) {
        throw new Error(`Direct media upload failed (${putRes.status})`);
      }

      return http.post<UploadMediaResponse>(API_PATH.INSTITUTE_COURSES.MEDIA_CONFIRM, {
        blobKey,
        fileName: file.name,
      });
    },

    createLab: (slug: string, payload: CreateCourseLabRequest) =>
      http.post<CourseLabDetailDto>(bySlug(API_PATH.INSTITUTE_COURSES.LABS, slug), payload),

    updateLab: (slug: string, labId: string, payload: UpdateCourseLabRequest) =>
      http.putById(
        // Still carries `{id}` after the slug is filled in — `putById` substitutes the lab id.
        bySlug(API_PATH.INSTITUTE_COURSES.LAB_BY_ID, slug) as PathWithId,
        labId,
        payload,
      ),

    deleteLab: (slug: string, labId: string) =>
      http.del(
        bySlug(API_PATH.INSTITUTE_COURSES.LAB_BY_ID, slug) as PathWithId,
        labId,
      ),

    createAssignment: (slug: string, payload: CreateCourseAssignmentRequest) =>
      http.post<CourseAssignmentDetailDto>(bySlug(API_PATH.INSTITUTE_COURSES.ASSIGNMENTS, slug), payload),

    updateAssignment: (slug: string, assignmentId: string, payload: UpdateCourseAssignmentRequest) =>
      http.putById(
        bySlug(API_PATH.INSTITUTE_COURSES.ASSIGNMENT_BY_ID, slug) as PathWithId,
        assignmentId,
        payload,
      ),

    deleteAssignment: (slug: string, assignmentId: string) =>
      http.del(
        bySlug(API_PATH.INSTITUTE_COURSES.ASSIGNMENT_BY_ID, slug) as PathWithId,
        assignmentId,
      ),

    createResource: (slug: string, payload: CreateCourseResourceRequest) =>
      http.post<CourseResourceDetailDto>(bySlug(API_PATH.INSTITUTE_COURSES.RESOURCES, slug), payload),

    updateResource: (slug: string, resourceId: string, payload: UpdateCourseResourceRequest) =>
      http.putById(
        bySlug(API_PATH.INSTITUTE_COURSES.RESOURCE_BY_ID, slug) as PathWithId,
        resourceId,
        payload,
      ),

    deleteResource: (slug: string, resourceId: string) =>
      http.del(
        bySlug(API_PATH.INSTITUTE_COURSES.RESOURCE_BY_ID, slug) as PathWithId,
        resourceId,
      ),

    createLecture: (slug: string, payload: CreateCourseLectureRequest) =>
      http.post<CreatedLectureDto>(bySlug(API_PATH.INSTITUTE_COURSES.LECTURES, slug), payload),

    updateLecture: (slug: string, lectureId: string, payload: UpdateCourseLectureRequest) =>
      http.putById(
        bySlug(API_PATH.INSTITUTE_COURSES.LECTURE_BY_ID, slug) as PathWithId,
        lectureId,
        payload,
      ),

    createCourse: (payload: CreateInstituteCourseRequest) =>
      http.post<CreatedInstituteCourseDto>(API_PATH.INSTITUTE_COURSES.LIST, payload),

    updateCourse: (slug: string, payload: UpdateInstituteCourseRequest) =>
      http.putById(
        API_PATH.INSTITUTE_COURSES.BY_ID,
        slug,
        payload,
      ),
  };
}

export type InstituteCoursesApi = ReturnType<typeof createInstituteCoursesApi>;
