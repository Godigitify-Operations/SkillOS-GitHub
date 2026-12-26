import type { Http } from "@/api/core/http";
import { API_PATH } from "./apipath";
import type {
  ChangePasswordRequest,
  LanguageOption,
  LoginRequest,
  LoginResponse,
  MyPermissionsResponse,
  NotificationPreferencesResponse,
  RefreshTokenRequest,
  UpdateMyConnectedAccountsRequest,
  UpdateMyInstituteRequest,
  InstituteProfileDto,
  UpdateMyLanguageRequest,
  UpdateMyProfileRequest,
  UpdateNotificationPreferencesRequest,
  UserResponse,
} from "./types/auth-types";

/**
 * "Who am I" and the raw credential endpoints on the .NET API.
 *
 * PURE: no `fetch`, no React, no `server-only`. It receives an `Http` (see api/core/http.ts) rather
 * than importing one, which is what lets the same functions run in the browser (with an access
 * token minted from the session cookie) and on the Next.js server (with the cookie's token read
 * directly). Both reach the same .NET API; only the credential differs. Every feature service
 * should be written this way.
 *
 * Two factories, because the two groups need opposite things from a transport:
 *
 *  - `createAuthApi`          — session-scoped reads. Needs an authenticated Http. Works on both
 *                               sides, and is what the client uses via `api.auth`.
 *  - `createAnonymousAuthApi` — login and refresh-token. These take NO bearer and must reach the
 *                               API directly, so in practice only the server wires them up
 *                               (`anonymousApi.auth` in api/server.ts). They are kept out of the
 *                               browser namespace on purpose: the browser's transport would attach
 *                               the very token they exist to produce, and their answer carries a
 *                               refresh token that must never reach client JavaScript.
 *
 * The browser's sign-in/sign-out — which post to THIS app's `/api/auth/*` routes to set and clear
 * the cookie — are `appLogin` / `appLogout` in `app-auth-api.ts`.
 */

export type {
  ChangePasswordRequest,
  LanguageOption,
  LoginRequest,
  LoginResponse,
  MenuPermissionResponse,
  MyPermissionsResponse,
  NotificationPreferenceItem,
  NotificationPreferencesResponse,
  RefreshTokenRequest,
  UpdateMyConnectedAccountsRequest,
  UpdateMyInstituteRequest,
  InstituteProfileDto,
  UpdateMyLanguageRequest,
  UpdateMyProfileRequest,
  UpdateNotificationPreferencesRequest,
  UserResponse,
  UserRoleResponse,
} from "./types/auth-types";

export function createAuthApi(http: Http) {
  return {
    /**
     * The caller's effective permissions.
     *
     * Sourced from the API rather than from the JWT on purpose: the token carries no role or
     * permission claims, and the API re-resolves authorization from the database on every request.
     * Permission changes therefore take effect immediately — but the token tells us nothing, so we
     * must ask.
     */
    myPermissions: (signal?: AbortSignal) =>
      http.get<MyPermissionsResponse>(API_PATH.AUTH.MY_PERMISSIONS, undefined, signal),

    /** The signed-in user's own record. */
    myProfile: (signal?: AbortSignal) =>
      http.get<UserResponse>(API_PATH.AUTH.PROFILE, undefined, signal),

    /** Updates the signed-in user's basic profile details. */
    updateProfile: (payload: UpdateMyProfileRequest) =>
      http.put<UserResponse>(API_PATH.AUTH.PROFILE, payload),

    /** Updates the signed-in institute admin's university/institute profile. */
    updateInstitute: (payload: UpdateMyInstituteRequest) =>
      http.put<InstituteProfileDto>(API_PATH.INSTITUTE_SETTINGS.ROOT, payload),

    /** Uploads a new profile photo to blob storage. */
    uploadProfileImage: (file: File) => {
      const formData = new FormData();
      formData.append("file", file);
      return http.postForm<UserResponse>(API_PATH.AUTH.PROFILE_IMAGE, formData);
    },

    /** Removes the signed-in user's profile photo from blob storage. */
    deleteProfileImage: () =>
      http.delPath<UserResponse>(API_PATH.AUTH.PROFILE_IMAGE),

    /** Updates the signed-in user's preferred language code. */
    updateLanguage: (payload: UpdateMyLanguageRequest) =>
      http.put<UserResponse>(API_PATH.AUTH.LANGUAGE, payload),

    /** Updates connected developer and career profile URLs. */
    updateConnectedAccounts: (payload: UpdateMyConnectedAccountsRequest) =>
      http.put<UserResponse>(API_PATH.AUTH.CONNECTED_ACCOUNTS, payload),

    /** Supported UI languages returned by the API. */
    languages: (signal?: AbortSignal) =>
      http.get<LanguageOption[]>(API_PATH.AUTH.LANGUAGES, undefined, signal),

    /** Verifies the current password, updates it, and re-issues the caller's session. */
    changePassword: (payload: ChangePasswordRequest) =>
      http.post<LoginResponse>(API_PATH.AUTH.CHANGE_PASSWORD, payload),

    /** Notification delivery preferences for the signed-in user. */
    myNotifications: (signal?: AbortSignal) =>
      http.get<NotificationPreferencesResponse>(API_PATH.AUTH.NOTIFICATIONS, undefined, signal),

    /** Updates notification delivery preferences for the signed-in user. */
    updateNotifications: (payload: UpdateNotificationPreferencesRequest) =>
      http.put<NotificationPreferencesResponse>(API_PATH.AUTH.NOTIFICATIONS, payload),

    /** Revokes the refresh token on the .NET API. */
    logout: () =>
      http.post<boolean, void>(API_PATH.AUTH.LOGOUT, undefined),
  };
}

export type AuthApi = ReturnType<typeof createAuthApi>;

export function createAnonymousAuthApi(http: Http) {
  return {
    login: (body: LoginRequest) =>
      http.post<LoginResponse, LoginRequest>(API_PATH.AUTH.LOGIN, body),

    /**
     * The API ROTATES the refresh token on every use (RefreshTokenHandler) — the old token
     * stops working the moment a new one is issued. Callers must persist the returned pair.
     */
    refresh: (body: RefreshTokenRequest) =>
      http.post<LoginResponse, RefreshTokenRequest>(API_PATH.AUTH.REFRESH_TOKEN, body),
  };
}

export type AnonymousAuthApi = ReturnType<typeof createAnonymousAuthApi>;
