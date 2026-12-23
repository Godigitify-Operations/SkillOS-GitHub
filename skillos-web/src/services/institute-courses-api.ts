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
import type { ProblemFunctionSignatureConfig } from "@/features/institute-contests/types/contest";
import { API_PATH } from "./apipath";

export const MAX_COURSE_MEDIA_SIZE_BYTES = 100 * 1024 * 1024; // 100 MB
export const ALLOWED_RESOURCE_FILE_EXTENSIONS = [
  ".pdf", ".doc", ".docx", ".ppt", ".pptx", ".txt", ".zip",
  ".png", ".jpg", ".jpeg"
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
  isPublished: boolean;
}

export interface InstituteCoursesQueryParams {
  search?: string;
  fieldOfStudyId?: number;
  programmeId?: number;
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
  universityId?: string;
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
  allowedLanguages: string[];
  setupSql?: string | null;
  runnerTemplateOverrides?: Record<string, string> | null;
  functionSignature?: ProblemFunctionSignatureConfig | null;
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
  programmeCourseId: string | null;
  isPublished: boolean;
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
  thumbnailBlob?: string | null;
  thumbnailUrl?: string | null;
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
  allowedLanguages?: string[] | null;
  setupSql?: string | null;
  runnerTemplateOverrides?: Record<string, string> | null;
  functionSignature?: ProblemFunctionSignatureConfig | null;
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
  allowedLanguages?: string[] | null;
  setupSql?: string | null;
  runnerTemplateOverrides?: Record<string, string> | null;
  functionSignature?: ProblemFunctionSignatureConfig | null;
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
  thumbnailBlob?: string | null;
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
  thumbnailBlob?: string | null;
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

export interface ManagedCourseAnnouncement {
  id: string; title: string; body: string; isPinned: boolean; isPublished: boolean;
}
const CHUNK_SIZE_BYTES = 2 * 1024 * 1024; // 2 MB
const CHUNK_UPLOAD_CONCURRENCY = 4;
const MAX_CHUNK_RETRIES = 3;

function putXhr(
  url: string,
  body: Blob | string,
  headers: Record<string, string>,
  onProgress?: (loadedBytes: number) => void,
): Promise<void> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("PUT", url, true);
    for (const [key, value] of Object.entries(headers)) {
      xhr.setRequestHeader(key, value);
    }

    if (onProgress) {
      xhr.upload.onprogress = (event) => {
        if (event.lengthComputable) {
          onProgress(event.loaded);
        }
      };
    }

    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        resolve();
      } else {
        const err = new Error(`Direct media upload failed (${xhr.status})`) as Error & { status?: number };
        err.status = xhr.status;
        reject(err);
      }
    };

    xhr.onerror = () => {
      reject(new Error("Direct media upload failed due to a network or CORS error."));
    };

    xhr.onabort = () => {
      reject(new Error("Media upload was cancelled."));
    };

    xhr.send(body);
  });
}

async function uploadChunkWithRetry(
  uploadUrl: string,
  chunk: Blob,
  blockId: string,
  onProgress: (loadedBytes: number) => void,
): Promise<void> {
  const separator = uploadUrl.includes("?") ? "&" : "?";
  const blockUrl = `${uploadUrl}${separator}comp=block&blockid=${encodeURIComponent(blockId)}`;

  for (let attempt = 1; attempt <= MAX_CHUNK_RETRIES; attempt++) {
    try {
      await putXhr(blockUrl, chunk, {}, onProgress);
      onProgress(chunk.size);
      return;
    } catch (err) {
      onProgress(0);
      const status = (err as { status?: number })?.status;
      const isNonRetryable = status !== undefined && status >= 400 && status < 500 && status !== 429 && status !== 408;
      if (isNonRetryable || attempt === MAX_CHUNK_RETRIES) {
        throw err;
      }
      await new Promise((r) => setTimeout(r, 500 * attempt));
    }
  }
}

async function uploadFileWithProgress(
  uploadUrl: string,
  file: File,
  contentType: string,
  onProgress?: (percent: number) => void,
): Promise<void> {
  if (file.size <= CHUNK_SIZE_BYTES) {
    await putXhr(
      uploadUrl,
      file,
      {
        "x-ms-blob-type": "BlockBlob",
        "Content-Type": contentType,
      },
      (loaded) => {
        if (onProgress && file.size > 0) {
          onProgress(Math.min(99, Math.round((loaded / file.size) * 100)));
        }
      },
    );
    return;
  }

  const totalChunks = Math.ceil(file.size / CHUNK_SIZE_BYTES);
  const blockIds: string[] = Array.from({ length: totalChunks }, (_, idx) =>
    btoa(String(idx).padStart(6, "0")),
  );
  const loadedPerChunk = new Float64Array(totalChunks);

  const reportTotalProgress = () => {
    if (!onProgress || file.size <= 0) return;
    let totalLoaded = 0;
    for (let i = 0; i < totalChunks; i++) {
      totalLoaded += loadedPerChunk[i];
    }
    onProgress(Math.min(99, Math.round((totalLoaded / file.size) * 100)));
  };

  let nextIndex = 0;
  const workerCount = Math.min(CHUNK_UPLOAD_CONCURRENCY, totalChunks);

  const workers = Array.from({ length: workerCount }, async () => {
    while (true) {
      const idx = nextIndex++;
      if (idx >= totalChunks) break;

      const start = idx * CHUNK_SIZE_BYTES;
      const end = Math.min(start + CHUNK_SIZE_BYTES, file.size);
      const chunk = file.slice(start, end);

      await uploadChunkWithRetry(uploadUrl, chunk, blockIds[idx], (loaded) => {
        loadedPerChunk[idx] = loaded;
        reportTotalProgress();
      });
    }
  });

  await Promise.all(workers);

  const blockListXml = `<?xml version="1.0" encoding="utf-8"?><BlockList>${blockIds
    .map((id) => `<Latest>${id}</Latest>`)
    .join("")}</BlockList>`;
  const separator = uploadUrl.includes("?") ? "&" : "?";
  const blockListUrl = `${uploadUrl}${separator}comp=blocklist`;

  await putXhr(blockListUrl, blockListXml, {
    "Content-Type": "application/xml",
    "x-ms-blob-content-type": contentType,
  });
}

export function createInstituteCoursesApi(http: Http) {
  return {
    setPublication: (id: string, isPublished: boolean) =>
      http.put<boolean>(API_PATH.COURSE_MANAGEMENT.PUBLICATION.replace("{id}", id), { isPublished }),
    announcements: (id: string) => http.getById<ManagedCourseAnnouncement[]>(API_PATH.COURSE_MANAGEMENT.ANNOUNCEMENT_LIST, id),
    saveAnnouncement: (body: { programmeCourseId: string; id?: string; title: string; body: string; isPinned: boolean; isPublished: boolean }) =>
      http.post<string>(API_PATH.COURSE_MANAGEMENT.ANNOUNCEMENTS, body),
    deleteAnnouncement: (id: string) =>
      http.del(API_PATH.COURSE_MANAGEMENT.ANNOUNCEMENT_BY_ID, id),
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

    getDepartments: (universityId?: string, signal?: AbortSignal) =>
      http.get<DepartmentOptionDto[]>(
        API_PATH.INSTITUTE_COURSES.DEPARTMENTS,
        universityId ? { universityId } : undefined,
        signal,
      ),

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

    uploadMedia: async (
      file: File,
      optionsOrOnProgress?: { isPublic?: boolean; onProgress?: (percent: number) => void } | ((percent: number) => void),
    ) => {
      const options = typeof optionsOrOnProgress === "function"
        ? { onProgress: optionsOrOnProgress }
        : optionsOrOnProgress;

      if (options?.isPublic) {
        const formData = new FormData();
        formData.append("file", file);
        return http.postForm<UploadMediaResponse>(
          `${API_PATH.INSTITUTE_COURSES.MEDIA_UPLOAD}?isPublic=true`,
          formData,
        );
      }

      const onProgress = options?.onProgress;
      onProgress?.(0);
      const sasRes = await http.post<RequestMediaUploadUrlResponse>(
        API_PATH.INSTITUTE_COURSES.MEDIA_UPLOAD_URL,
        { fileName: file.name, fileSizeBytes: file.size },
      );

      const { uploadUrl, blobKey, contentType } = sasRes.data;
      await uploadFileWithProgress(uploadUrl, file, contentType, onProgress);

      const confirmRes = await http.post<UploadMediaResponse>(API_PATH.INSTITUTE_COURSES.MEDIA_CONFIRM, {
        blobKey,
        fileName: file.name,
      });
      onProgress?.(100);
      return confirmRes;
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

    deleteLecture: (slug: string, lectureId: string) =>
      http.del(
        bySlug(API_PATH.INSTITUTE_COURSES.LECTURE_BY_ID, slug) as PathWithId,
        lectureId,
      ),

    deleteModule: (slug: string, moduleId: string) =>
      http.del(
        bySlug(API_PATH.INSTITUTE_COURSES.MODULE_BY_ID, slug) as PathWithId,
        moduleId,
      ),

    createCourse: (payload: CreateInstituteCourseRequest) =>
      http.post<CreatedInstituteCourseDto>(API_PATH.INSTITUTE_COURSES.LIST, payload),

    updateCourse: (slug: string, payload: UpdateInstituteCourseRequest) =>
      http.putById(
        API_PATH.INSTITUTE_COURSES.BY_ID,
        slug,
        payload,
      ),

    deleteCourse: (slug: string) =>
      http.del(
        API_PATH.INSTITUTE_COURSES.BY_ID,
        slug,
      ),
  };
}

export type InstituteCoursesApi = ReturnType<typeof createInstituteCoursesApi>;
