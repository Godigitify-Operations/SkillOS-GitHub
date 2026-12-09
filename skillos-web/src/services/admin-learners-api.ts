import type { Http } from "@/api/core/http";
import type { QueryParams } from "@/services/utils/list-query-params";
import type {
  GetInstituteBatchesResponseDto,
  GetInstituteStudentsParams,
  InstituteStudentTableRowDto,
  InviteStudentsRequestDto,
  StudentInvitationDto,
} from "./institute-students-api";
import { API_PATH } from "./apipath";

export interface AdminUniversityOptionDto {
  id: string;
  name: string;
  logoUrl?: string | null;
}

export interface AdminLearnerTableRowDto extends InstituteStudentTableRowDto {
  universityId?: string | null;
  universityName?: string | null;
}

export interface GetAdminLearnersParams extends GetInstituteStudentsParams {
  universityId?: string;
  student?: string;
  rollNumber?: string;
  dateFrom?: string;
  dateTo?: string;
}

export interface GetAdminLearnerBatchesResponseDto
  extends Omit<GetInstituteBatchesResponseDto, "universityId" | "universityName"> {
  universityId?: string | null;
  universityName?: string | null;
  universities: AdminUniversityOptionDto[];
}

export interface InviteAdminLearnersRequestDto extends InviteStudentsRequestDto {
  universityId: string;
}

export function createAdminLearnersApi(http: Http) {
  return {
    getLearners: (params?: GetAdminLearnersParams, signal?: AbortSignal) =>
      http.get<{
        items: AdminLearnerTableRowDto[];
        totalCount: number;
        page: number;
        pageSize: number;
        totalEnrolled: number;
        totalPending: number;
      }>(
        API_PATH.ADMIN_LEARNERS.LIST,
        params as QueryParams | undefined,
        signal,
      ),

    getBatches: (universityId?: string, signal?: AbortSignal) =>
      http.get<GetAdminLearnerBatchesResponseDto>(
        API_PATH.ADMIN_LEARNERS.BATCHES,
        universityId ? { universityId } : undefined,
        signal,
      ),

    inviteLearners: (payload: InviteAdminLearnersRequestDto) =>
      http.post<StudentInvitationDto[]>(API_PATH.ADMIN_LEARNERS.INVITE, payload),
  };
}

export type AdminLearnersApi = ReturnType<typeof createAdminLearnersApi>;
