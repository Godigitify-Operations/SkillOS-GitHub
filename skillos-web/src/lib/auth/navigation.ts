import { NavSection } from "@/services/types/enums";
import type { MenuPermissionResponse, MyPermissionsResponse } from "@/services/types/auth-types";

/**
 * Turns the permissions response into the three parts of the sidebar.
 *
 * Every row here is a menu the API said this user holds, so there is no filtering left to do — the
 * shape is the only thing being decided. Sorting is by `displayOrder`, which is a sort key WITHIN a
 * section: a console module sits at the position of its lowest-ordered visible row, which is why no
 * module needs an order column of its own.
 */

export interface NavRow {
  menuId: number;
  label: string;
  /** Null for a parent row that only expands. */
  route: string | null;
  /** A lucide icon name; resolve it with `navIcon()`. */
  icon: string | null;
  children: NavRow[];
}

export interface NavGroup {
  moduleId: number;
  label: string;
  rows: NavRow[];
}

export interface Navigation {
  portal: NavRow[];
  console: NavGroup[];
  pinned: NavRow[];
}

export const EMPTY_NAVIGATION: Navigation = { portal: [], console: [], pinned: [] };

interface FlatMenu extends MenuPermissionResponse {
  moduleId: number;
  moduleName: string;
}

function toRow(menu: FlatMenu, children: FlatMenu[]): NavRow {
  return {
    menuId: menu.menuId,
    label: menu.name,
    route: menu.route,
    icon: menu.icon,
    children: children
      .sort((a, b) => a.displayOrder - b.displayOrder)
      .map((child) => toRow(child, [])),
  };
}

/**
 * Top-level rows for one section, children attached.
 *
 * A child whose parent the user does NOT hold is promoted to top level rather than dropped. That
 * combination should not occur — parents and children are granted together — but losing a row the
 * API explicitly returned is the worse failure of the two.
 */
function rowsFor(menus: FlatMenu[]): NavRow[] {
  const held = new Set(menus.map((menu) => menu.menuId));
  const childrenOf = new Map<number, FlatMenu[]>();

  for (const menu of menus) {
    if (menu.parentMenuId !== null && held.has(menu.parentMenuId)) {
      const siblings = childrenOf.get(menu.parentMenuId) ?? [];
      siblings.push(menu);
      childrenOf.set(menu.parentMenuId, siblings);
    }
  }

  return menus
    .filter((menu) => menu.parentMenuId === null || !held.has(menu.parentMenuId))
    .sort((a, b) => a.displayOrder - b.displayOrder)
    .map((menu) => toRow(menu, childrenOf.get(menu.menuId) ?? []));
}

export function buildNavigation(response: MyPermissionsResponse | undefined): Navigation {
  const menus: FlatMenu[] = (response?.modules ?? []).flatMap((module) =>
    module.menus.map((menu) => ({ ...menu, moduleId: module.moduleId, moduleName: module.name })),
  );

  const consoleMenus = menus.filter((menu) => menu.navSection === NavSection.Console);
  const byModule = new Map<number, FlatMenu[]>();
  for (const menu of consoleMenus) {
    byModule.set(menu.moduleId, [...(byModule.get(menu.moduleId) ?? []), menu]);
  }

  const consoleGroups: NavGroup[] = [...byModule.values()]
    .map((group) => ({
      moduleId: group[0].moduleId,
      label: group[0].moduleName,
      rows: rowsFor(group),
    }))
    .filter((group) => group.rows.length > 0)
    .sort(
      (a, b) =>
        Math.min(...a.rows.map((row) => row.menuId)) - Math.min(...b.rows.map((row) => row.menuId)),
    );

  return {
    portal: rowsFor(menus.filter((menu) => menu.navSection === NavSection.Portal)),
    console: consoleGroups,
    pinned: rowsFor(menus.filter((menu) => menu.navSection === NavSection.Pinned)),
  };
}
