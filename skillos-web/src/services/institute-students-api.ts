import type { Http } from "@/api/core/http";
import type { QueryParams } from "@/services/utils/list-query-params";
import { API_PATH } from "./apipath";

export const STUDENT_ROLL_NUMBER_MAX_LENGTH = 100;

export interface InstituteStudentTableRowDto {
  id: string;
  email: string;
  fullName: string;
  rollNumber?: string | null;
  cohortId?: string | null;
  cohortName?: string | null;
  status: string;
  createdAt: string;
  activatedAt?: string | null;
}

export interface GetInstituteStudentsParams {
  search?: string;
  student?: string;
  rollNumber?: string;
  cohortId?: string;
  batchName?: string;
  status?: string;
  dateFrom?: string;
  dateTo?: string;
  page?: number;
  pageSize?: number;
}

export interface BatchOptionDto {
  id?: string;
  name: string;
  code?: string;
  startYear?: number;
  endYear?: number;
  programmeId?: number | null;
  currentSemester?: number | null;
  semesters?: number[];
  studentCount: number;
}

export interface GetInstituteBatchesResponseDto {
  universityId: string;
  universityName: string;
  universityLogoUrl?: string | null;
  batches: BatchOptionDto[];
}

export interface StudentInviteItemDto {
  email: string;
  fullName?: string;
  rollNumber?: string;
}

export interface InviteStudentsRequestDto {
  cohortId?: string;
  batchName?: string;
  programmeId?: number;
  semester?: number | null;
  students: StudentInviteItemDto[];
}

export interface StudentInvitationDto {
  id: string;
  email: string;
  fullName?: string | null;
  rollNumber?: string | null;
  batchName?: string | null;
  semester?: number | null;
  status: string;
  message?: string | null;
  activationUrl: string;
  expiresAt: string;
}

export interface ValidateInvitationResponseDto {
  fullName: string;
  email: string;
  universityName: string;
  universityLogoUrl?: string | null;
  batchName?: string | null;
  roleType?: string | null;
}

export interface ActivateStudentRequestDto {
  token: string;
  password: string;
  firstName?: string;
  lastName?: string;
}

export function createInstituteStudentsApi(http: Http) {
  return {
    getStudents: (params?: GetInstituteStudentsParams, signal?: AbortSignal) =>
      http.get<{ items: InstituteStudentTableRowDto[]; totalCount: number; page: number; pageSize: number }>(
        API_PATH.INSTITUTE_STUDENTS.LIST,
        params as QueryParams | undefined,
        signal,
      ),

    getBatches: (signal?: AbortSignal) =>
      http.get<GetInstituteBatchesResponseDto>(API_PATH.INSTITUTE_STUDENTS.BATCHES, undefined, signal),

    inviteStudents: (payload: InviteStudentsRequestDto) =>
      http.post<StudentInvitationDto[]>(API_PATH.INSTITUTE_STUDENTS.INVITE, payload),

    updateRollNumber: (id: string, rollNumber: string | null) =>
      http.patch<unknown>(API_PATH.INSTITUTE_STUDENTS.UPDATE_ROLL_NUMBER, id, { rollNumber }),

    resendInvite: (id: string) =>
      http.post<unknown>(API_PATH.INSTITUTE_STUDENTS.RESEND_INVITE(id), {}),

    revokeInvite: (id: string) =>
      http.post<unknown>(API_PATH.INSTITUTE_STUDENTS.REVOKE(id), {}),

    removeStudent: (id: string) =>
      http.del(API_PATH.INSTITUTE_STUDENTS.REMOVE, id),

    moveBatch: (id: string, targetCohortId: string) =>
      http.post<unknown>(API_PATH.INSTITUTE_STUDENTS.MOVE_BATCH(id), { targetCohortId }),
  };
}

export function createInvitationApi(http: Http) {
  return {
    validate: (token: string, signal?: AbortSignal) =>
      http.get<ValidateInvitationResponseDto>(
        API_PATH.INVITATION.VALIDATE,
        { token },
        signal,
      ),

    activate: (payload: ActivateStudentRequestDto) =>
      http.post<{ userId: string; token: string; refreshToken: string }>(
        API_PATH.INVITATION.ACTIVATE,
        payload,
      ),
  };
}

export type InstituteStudentsApi = ReturnType<typeof createInstituteStudentsApi>;
export type InvitationApi = ReturnType<typeof createInvitationApi>;
