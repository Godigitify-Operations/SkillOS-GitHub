import { MenuType, type PermissionType } from "@/services/types/enums";
import type { MyPermissionsResponse } from "@/services/types/auth-types";

/**
 * Helpers over GET /api/users/me/permissions.
 *
 * Remember what this is for: hiding UI the user can't use. It is NOT enforcement. The .NET
 * AuthenticationPreprocessor re-resolves permissions from the database on every request, so a user
 * who hand-crafts a request still gets a 403. Hiding a button is a courtesy, not a lock.
 */

export type PermissionMap = ReadonlyMap<number, ReadonlySet<number>>;

export function toPermissionMap(response: MyPermissionsResponse | undefined): PermissionMap {
  const map = new Map<number, Set<number>>();
  for (const mod of response?.modules ?? []) {
    for (const menu of mod.menus) {
      map.set(menu.menuId, new Set(menu.permissions));
    }
  }
  return map;
}

export function can(permissions: PermissionMap, menu: MenuType, permission: PermissionType): boolean {
  return permissions.get(menu)?.has(permission) ?? false;
}

/** True if the user holds ANY permission on the menu — i.e. the nav item should appear at all. */
export function canSeeMenu(permissions: PermissionMap, menu: MenuType): boolean {
  return (permissions.get(menu)?.size ?? 0) > 0;
}

/**
 * Navigation is NOT here. It is built from the same response by lib/auth/navigation.ts, because the
 * API now sends each menu's route, icon, order and section along with its permissions — one answer,
 * so the sidebar and the permission set cannot disagree.
 *
 * What lives here is the permission MODEL: `can` gates a control, `canSeeMenu` answers whether a
 * menu is reachable at all. Hiding a control is a courtesy — the .NET AuthenticationPreprocessor
 * re-resolves permissions from the database on every request, so a hand-crafted request still 403s.
 */
