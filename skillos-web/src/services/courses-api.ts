import type { Http } from "@/api/core/http";
import type { PagedResult } from "@/services/types/api-types";
import type { ListQueryParams } from "@/services/types/common-types";
import { toListQueryParams } from "@/services/utils/list-query-params";
import { API_PATH } from "./apipath";

export interface CourseHighlightDto {
  id: string;
  title: string;
  description: string;
  iconUrl: string | null;
  orderIndex: number;
}

export interface CareerOutcomeDto {
  id: string;
  roleTitle: string;
  description: string | null;
  averageSalary: string | null;
  orderIndex: number;
}

export interface LessonDto {
  id: string;
  lessonNumber: string;
  title: string;
  lessonType: "Video" | "Coding Lab" | "Article" | "Quiz" | string;
  durationFormatted: string;
  videoUrl: string | null;
  isFreePreview: boolean;
  orderIndex: number;
}

export interface ModuleDto {
  id: string;
  title: string;
  lessonCountSummary: string | null;
  orderIndex: number;
  lessons: LessonDto[];
}

export interface ProjectDto {
  id: string;
  title: string;
  description: string;
  thumbnailUrl: string | null;
  iconUrl: string | null;
  toolsUsed: string[];
  orderIndex: number;
}

export interface InstructorDto {
  id: string;
  name: string;
  title: string;
  bio: string;
  avatarUrl: string | null;
  isVerified: boolean;
  experienceYears: string;
  totalCourses: string;
  totalLearners: string;
  email?: string | null;
}

export interface ReviewDto {
  id: string;
  authorName: string;
  authorSubtitle: string;
  authorAvatarUrl: string | null;
  rating: number;
  comment: string;
  createdAt: string;
}

export interface CourseDetailsDto {
  id: string;
  title: string;
  slug: string;
  subtitle: string;
  category: string;
  categoryCode: number | null;
  difficultyLevel: string;
  badgeText: string | null;
  durationWeeks: number;
  totalHours: number;
  totalModules: number;
  totalLessons: number;
  basePrice: number;
  discountedPrice: number;
  discountPercentage: number;
  discountExpiresAt: string | null;
  thumbnailUrl: string | null;
  previewVideoUrl: string | null;
  previewVideoDuration: string | null;
  averageRating: number;
  totalRatings: number;
  totalLearners: number;
  isUniversityCourse?: boolean;
  universityName?: string | null;
  programmeName?: string | null;
  courseCode?: string | null;
  semester?: number | null;
  credits?: number | null;
  relatedTopics: string[];
  instructor: InstructorDto | null;
  whatYouWillLearn: CourseHighlightDto[];
  targetAudience: CourseHighlightDto[];
  careerOutcomes: CareerOutcomeDto[];
  modules: ModuleDto[];
  projects: ProjectDto[];
  reviews: ReviewDto[];
}

export interface CourseSummaryDto {
  id: string;
  title: string;
  slug: string;
  courseCode?: string | null;
  subtitle: string;
  category: string;
  difficultyLevel: string;
  badgeText: string | null;
  durationWeeks: number;
  totalHours: number;
  totalModules: number;
  totalLessons: number;
  basePrice: number;
  discountedPrice: number;
  thumbnailUrl: string | null;
  averageRating: number;
  totalRatings: number;
  totalLearners: number;
  instructorName: string | null;
  language?: string;
}

export interface UniversityCourseSummaryDto extends CourseSummaryDto {
  semester: number;
  courseCode: string;
  courseClassification: string | null;
  credits: number | null;
  displayOrder: number;
}

export interface ProgrammeOptionDto {
  id: number;
  name: string;
  code: string | null;
  slug: string;
  courseCount: number;
}

export interface UniversityCoursesResponseDto {
  universityId: string | null;
  universityName: string;
  universityLogoUrl: string | null;
  programmeId: number | null;
  programmeName: string;
  programmes: ProgrammeOptionDto[];
  availableSemesters: number[];
  items: PagedResult<UniversityCourseSummaryDto>;
}

export interface CoursesByStageResponseDto {
  stage?: string;
  courses: string[];
  coursesByStage: Record<string, string[]>;
}

export interface UniversityCoursesQueryParams {
  semester?: number;
  programmeId?: number;
  universityId?: string;
  search?: string;
  sortBy?: string;
  sortDirection?: "asc" | "desc";
  page?: number;
  pageSize?: number;
}

export interface CreatedCourseDto {
  courseId: string;
  title: string;
  slug: string;
  courseCode?: string | null;
}

export interface CourseHighlightInputDto {
  title: string;
  description: string;
  iconBlob?: string | null;
}

export interface CourseCareerOutcomeInputDto {
  roleTitle: string;
  description?: string | null;
  averageSalary?: string | null;
}

export interface CourseProjectInputDto {
  title: string;
  description: string;
  thumbnailUrl?: string | null;
  toolsUsed: string[];
}

export interface CourseInstructorInputDto {
  name: string;
  title: string;
  bio: string;
  avatarBlob?: string | null;
  isVerified: boolean;
  experienceYears: string;
  totalCourses: string;
  totalLearners: string;
  email?: string | null;
}

export interface AdminCourseDetailDto {
  courseId: string;
  title: string;
  slug: string;
  courseCode?: string | null;
  subtitle: string;
  category: number | null;
  difficultyLevel: number;
  language: number;
  badgeText: string | null;
  durationWeeks: number;
  totalHours: number;
  basePrice: number;
  discountedPrice: number;
  discountExpiresAt: string | null;
  thumbnailBlob: string;
  thumbnailUrl: string | null;
  previewVideoBlob: string;
  previewVideoUrl: string | null;
  previewVideoDuration: string | null;
  isPublished: boolean;
  relatedTopics: string[];
  instructorId: string;
  instructor: InstructorDto | null;
  whatYouWillLearn: CourseHighlightInputDto[];
  targetAudience: CourseHighlightInputDto[];
  careerOutcomes: CourseCareerOutcomeInputDto[];
  projects: CourseProjectInputDto[];
}

export interface CreateCourseRequest {
  title: string;
  courseCode?: string | null;
  subtitle: string;
  category: number | null;
  difficultyLevel: number;
  language: number;
  badgeText?: string | null;
  durationWeeks: number;
  totalHours: number;
  basePrice: number;
  discountedPrice: number;
  discountExpiresAt?: string | null;
  thumbnailBlob?: string | null;
  previewVideoBlob?: string | null;
  previewVideoDuration?: string | null;
  isPublished: boolean;
  initialModuleName?: string | null;
  relatedTopics: string[];
  instructorId?: string | null;
  newInstructor?: CourseInstructorInputDto | null;
  whatYouWillLearn: CourseHighlightInputDto[];
  targetAudience: CourseHighlightInputDto[];
  careerOutcomes: CourseCareerOutcomeInputDto[];
  projects: CourseProjectInputDto[];
}

export type UpdateCourseRequest = Omit<CreateCourseRequest, "initialModuleName">;

export function createCoursesApi(http: Http) {
  return {
    getAll: (params: ListQueryParams = {}, signal?: AbortSignal) =>
      http.get<PagedResult<CourseSummaryDto>>(API_PATH.COURSES.LIST, toListQueryParams(params), signal),
    getUniversityCourses: (params: UniversityCoursesQueryParams = {}, signal?: AbortSignal) =>
      http.get<UniversityCoursesResponseDto>(
        API_PATH.COURSES.UNIVERSITY,
        {
          semester: params.semester,
          programmeId: params.programmeId,
          universityId: params.universityId,
          search: params.search,
          sortBy: params.sortBy,
          sortDirection: params.sortDirection,
          page: params.page,
          pageSize: params.pageSize,
        },
        signal,
      ),
    getByStage: (stage?: string) =>
      http.get<CoursesByStageResponseDto>(API_PATH.COURSES.BY_STAGE, { stage: stage?.trim() || undefined }),
    getBySlug: (slug: string, signal?: AbortSignal) =>
      http.get<CourseDetailsDto>(
        API_PATH.COURSES.BY_SLUG.replace("{slug}", encodeURIComponent(slug)),
        undefined,
        signal,
      ),
    getAdminBySlug: (slug: string, signal?: AbortSignal) =>
      http.get<AdminCourseDetailDto>(
        API_PATH.COURSES.ADMIN_DETAIL.replace("{slug}", encodeURIComponent(slug)),
        undefined,
        signal,
      ),
    create: (payload: CreateCourseRequest) =>
      http.post<CreatedCourseDto>(API_PATH.COURSES.LIST, payload),
    update: (slug: string, payload: UpdateCourseRequest) =>
      http.put<CreatedCourseDto>(
        API_PATH.COURSES.BY_SLUG.replace("{slug}", encodeURIComponent(slug)),
        payload,
      ),
  };
}

export type CoursesApi = ReturnType<typeof createCoursesApi>;

