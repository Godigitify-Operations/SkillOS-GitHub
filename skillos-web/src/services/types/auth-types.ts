import type { NavSection, PermissionType } from "./enums";

/**
 * Auth DTOs.
 *
 * These live in `types/` rather than in auth-api.ts because the Next.js server needs them too —
 * lib/auth/session.ts and lib/api/server.ts build the session cookie from LoginResponse, and those
 * modules must not pull in the browser-side apiClient. auth-api.ts re-exports them, so feature code
 * can still import everything auth-related from one place.
 */

export interface LoginRequest {
  userName: string;
  password: string;
}

/** POST /api/auth/login and POST /api/auth/refresh both return this. */
export interface LoginResponse {
  userId: string;
  token: string;
  refreshToken: string;
  /** ISO-8601 UTC. */
  tokenExpiresAt: string;
  refreshTokenExpiresAt: string;
}

export interface RefreshTokenRequest {
  refreshToken: string;
}

/**
 * The access token as this app's own routes hand it to the browser — `GET/POST /api/auth/token`,
 * and folded into the sign-in and register responses so the first call of a new session skips that
 * round trip.
 *
 * **The refresh token is deliberately not here.** It is the durable credential and stays in the
 * httpOnly cookie; what crosses this boundary is one ≤60-minute bearer. Never widen this shape to
 * carry the pair — see lib/auth/access-token.ts.
 */
export interface AccessTokenResponse {
  token: string;
  /** ISO-8601 UTC. */
  expiresAt: string;
}

/**
 * A user record as `GET /api/auth/me` returns it.
 *
 * This lived in `user-api.ts` while there was a Users screen. It is here now because the only
 * caller left is `myProfile` — "who am I", which is a session read, not a user-management one. When
 * a user-management feature comes back, it should import this rather than declare a second,
 * near-identical shape: two definitions of the same DTO drift, and the one that drifts is always
 * the one nobody is looking at.
 */
export interface UserRoleResponse {
  roleId: string;
  name: string;
}

export interface InstituteProfileDto {
  id: string;
  name: string;
  shortName?: string | null;
  code?: string | null;
  shortDescription: string;
  websiteUrl?: string | null;
  logoUrl?: string | null;
  city: string;
  region?: string | null;
  country: string;
  address?: string | null;
  foundedYear?: number | null;
  contactEmail?: string | null;
  contactPhone?: string | null;
}

export interface UpdateMyInstituteRequest {
  name: string;
  shortName?: string | null;
  shortDescription?: string | null;
  websiteUrl?: string | null;
  city: string;
  region?: string | null;
  country: string;
  address?: string | null;
  foundedYear?: number | null;
  contactEmail?: string | null;
  contactPhone?: string | null;
}

export interface UserResponse {
  id: string;
  userName: string;
  fullName: string | null;
  firstName?: string | null;
  lastName?: string | null;
  location?: string | null;
  state?: string | null;
  email: string | null;
  phone: string | null;
  isActive: boolean;
  languageCode: string | null;
  profileImageUrl?: string | null;
  signUpProvider?: string | null;
  gitHubUrl?: string | null;
  linkedInUrl?: string | null;
  portfolioUrl?: string | null;
  /** ISO-8601 UTC. */
  createdAt: string;
  updatedAt: string | null;
  institute?: InstituteProfileDto | null;
  roles: UserRoleResponse[];
}

export interface UpdateMyProfileRequest {
  firstName?: string | null;
  lastName?: string | null;
  phone?: string | null;
  location?: string | null;
  state?: string | null;
}

export interface UpdateMyLanguageRequest {
  languageCode: string;
}

export interface UpdateMyConnectedAccountsRequest {
  gitHubUrl?: string | null;
  linkedInUrl?: string | null;
  portfolioUrl?: string | null;
}

export interface LanguageOption {
  code: string;
  label: string;
  available: boolean;
}

export interface ChangePasswordRequest {
  currentPassword: string;
  newPassword: string;
  signOutOtherDevices: boolean;
}

export interface NotificationPreferenceItem {
  key: string;
  enableInApp: boolean;
  enableEmail: boolean;
  title?: string | null;
  hint?: string | null;
  isAvailable?: boolean;
}

export interface NotificationPreferencesResponse {
  items: NotificationPreferenceItem[];
}

export interface UpdateNotificationPreferencesRequest {
  items: NotificationPreferenceItem[];
}

export interface MenuPermissionResponse {
  /** Matches a MenuType member — 101 = ManageUsers. */
  menuId: number;
  name: string;
  /** The path this row opens. Null for a parent row that only expands. */
  route: string | null;
  /** A lucide icon name; unknown names fall back — see components/layout/nav-icons.ts. */
  icon: string | null;
  displayOrder: number;
  navSection: NavSection;
  parentMenuId: number | null;
  permissions: PermissionType[];
}

export interface ModulePermissionResponse {
  moduleId: number;
  name: string;
  menus: MenuPermissionResponse[];
}

export interface MyPermissionsResponse {
  userId: string;
  userName: string;
  isBatchScopedInstructor?: boolean;
  isSkillOsMentor?: boolean;
  /** Both the permission set and the navigation — see lib/auth/navigation.ts. */
  modules: ModulePermissionResponse[];
}
