import type { Http } from "@/api/core/http";
import type { PathWithId } from "@/api/core/transport";
import type { PagedResult } from "@/services/types/api-types";
import type {
  EducationLevel,
  ProgrammeMode,
  ProgrammeStatus,
} from "@/services/types/enums";
import { API_PATH } from "./apipath";

export interface ProgrammeTableRowDto {
  id: number;
  universityId: string;
  universityName: string;
  name: string;
  code: string | null;
  slug: string;
  educationLevel: EducationLevel;
  fieldOfStudyId: number | null;
  fieldOfStudyName: string | null;
  durationYears: number | null;
  programMode: ProgrammeMode;
  tuitionFee: number | null;
  eligibilityCriteria: string | null;
  degreeAwarded: string | null;
  status: ProgrammeStatus;
  coursesCount: number;
  intakesCount: number;
  createdAt: string;
}

export interface ProgrammeFieldOfStudyOptionDto {
  id: number;
  name: string;
}

export interface ProgrammeUniversityOptionDto {
  id: string;
  name: string;
}

export interface ProgrammeLookupsDto {
  fieldsOfStudy: ProgrammeFieldOfStudyOptionDto[];
  universities: ProgrammeUniversityOptionDto[];
  isSuperAdmin: boolean;
}

export interface ProgrammesQueryParams {
  search?: string;
  universityId?: string;
  fieldOfStudyId?: number;
  status?: ProgrammeStatus;
  programMode?: ProgrammeMode;
  educationLevel?: EducationLevel;
  sortBy?: string;
  sortDirection?: "asc" | "desc";
  page?: number;
  pageSize?: number;
}

export interface CreateProgrammeRequest {
  universityId?: string;
  name: string;
  code?: string | null;
  educationLevel: EducationLevel;
  fieldOfStudyId?: number | null;
  durationYears?: number | null;
  programMode: ProgrammeMode;
  tuitionFee?: number | null;
  eligibilityCriteria?: string | null;
  degreeAwarded?: string | null;
  status: ProgrammeStatus;
}

export interface UpdateProgrammeRequest {
  universityId?: string | null;
  name: string;
  code?: string | null;
  educationLevel: EducationLevel;
  fieldOfStudyId?: number | null;
  durationYears?: number | null;
  programMode: ProgrammeMode;
  tuitionFee?: number | null;
  eligibilityCriteria?: string | null;
  degreeAwarded?: string | null;
  status: ProgrammeStatus;
}

export function createProgrammesApi(http: Http) {
  return {
    getTable: (params: ProgrammesQueryParams = {}, signal?: AbortSignal) =>
      http.get<PagedResult<ProgrammeTableRowDto>>(
        API_PATH.INSTITUTE_PROGRAMMES.LIST,
        params as Record<string, string | number | boolean | undefined>,
        signal,
      ),

    getById: (id: number, signal?: AbortSignal) =>
      http.get<ProgrammeTableRowDto>(
        API_PATH.INSTITUTE_PROGRAMMES.BY_ID.replace("{id}", String(id)),
        undefined,
        signal,
      ),

    getLookups: (signal?: AbortSignal) =>
      http.get<ProgrammeLookupsDto>(API_PATH.INSTITUTE_PROGRAMMES.LOOKUPS, undefined, signal),

    create: (payload: CreateProgrammeRequest) =>
      http.post<ProgrammeTableRowDto, CreateProgrammeRequest>(
        API_PATH.INSTITUTE_PROGRAMMES.LIST,
        payload,
      ),

    update: (id: number, payload: UpdateProgrammeRequest) =>
      http.putById<UpdateProgrammeRequest>(
        API_PATH.INSTITUTE_PROGRAMMES.BY_ID as PathWithId,
        String(id),
        payload,
      ),

    delete: (id: number) =>
      http.del(API_PATH.INSTITUTE_PROGRAMMES.BY_ID as PathWithId, String(id)),
  };
}
