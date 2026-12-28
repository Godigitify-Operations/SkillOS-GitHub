"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronDown } from "lucide-react";
import {
  SidebarGroup,
  SidebarGroupContent,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSkeleton,
  SidebarMenuSub,
  SidebarMenuSubButton,
  SidebarMenuSubItem,
} from "@/components/ui/sidebar";
import { comingSoon } from "@/lib/coming-soon";
import { useSession } from "@/lib/auth/use-session";
import {
  ADMIN_CONTESTS_PATH,
  ADMIN_COURSES_PATH,
  ADMIN_PROGRAMMES_PATH,
  ADMIN_SUBMISSIONS_PATH,
  INSTITUTE_CONTESTS_PATH,
  INSTITUTE_COURSES_PATH,
  INSTITUTE_PROGRAMMES_PATH,
  INSTITUTE_STUDENTS_PATH,
  INSTITUTE_SUBMISSIONS_PATH,
  STUDENT_SUBMISSIONS_PATH,
  toMentorPortalRoute,
} from "@/lib/routes";
import { MenuType } from "@/services/types/enums";
import type { NavRow } from "@/lib/auth/navigation";
import { cn } from "@/lib/utils";
import { NAV_ICON } from "./nav-row";
import { hasPage } from "./implemented-routes";
import { NavIcon } from "./nav-icons";

/**
 * The sidebar's rows — rendered once in the desktop column and again inside the mobile sheet, which
 * is why this is its own file rather than part of either.
 *
 * **Every row comes from `GET /api/auth/me/permissions`.** There is no list of screens in this
 * repository any more: the API returns the menus this user holds, each with its label, icon, route,
 * order and section, and this file draws them. Granting a menu adds a row for that user on their
 * next session, with no deploy; revoking one takes it away.
 *
 * Two things are still decided here, because the server cannot know them:
 *   - whether a page exists at a route (`implemented-routes.ts`),
 *   - which icon component a seeded icon name means (`nav-icons.ts`).
 */

/**
 * The super admin's sidebar order. Its menus span two modules (Administration and Institute Admin),
 * and console groups are ordered by module, so the interleaving cannot come from `displayOrder`
 * alone without reordering the institute admin's own sidebar. This only ORDERS rows — which rows
 * appear is still decided by the API's grants; a held menu not listed here goes last.
 */
const SUPER_ADMIN_MENU_ORDER: readonly number[] = [
  MenuType.AdminDashboard,
  MenuType.ManageInstitutes,
  MenuType.ManageLearners,
  MenuType.ManageBatches,
  MenuType.InstituteProgrammes,
  MenuType.InstituteCourses,
  MenuType.ManageMentors,
  MenuType.InstituteContests,
  MenuType.InstituteSubmissions,
  MenuType.ManageRoles,
  MenuType.ActivityLogs,
];

function superAdminRank(row: NavRow) {
  const index = SUPER_ADMIN_MENU_ORDER.indexOf(row.menuId);
  return index === -1 ? SUPER_ADMIN_MENU_ORDER.length : index;
}

interface Props {
  /** Closes the mobile sheet after a row is chosen. Absent on the desktop sidebar. */
  onNavigate?: () => void;
  collapsed?: boolean;
}

/**
 * `/admin` is a prefix of `/admin/users`, so a plain `startsWith` would light both rows at once.
 * A row is matched exactly when another visible row extends it — which is derived from the rows
 * themselves rather than from a flag somebody has to remember to set.
 */
function useIsActive(routes: string[]) {
  const pathname = usePathname();

  return (route: string) => {
    const isPrefixOfAnother = routes.some(
      (other) => other !== route && other.startsWith(`${route}/`)
    );
    return isPrefixOfAnother
      ? pathname === route
      : pathname === route || pathname.startsWith(`${route}/`);
  };
}

function Row({
  row,
  isActive,
  onNavigate,
  nested = false,
}: {
  row: NavRow;
  isActive: (route: string) => boolean;
  onNavigate?: () => void;
  nested?: boolean;
}) {
  const active = hasPage(row.route) && isActive(row.route);

  if (nested) {
    return (
      <SidebarMenuSubItem>
        {!hasPage(row.route) ? (
          <SidebarMenuSubButton
            isActive={active}
            render={<button type="button" />}
            onClick={() => {
              comingSoon(row.label);
              onNavigate?.();
            }}
          >
            <NavIcon name={row.icon} className={NAV_ICON} />
            <span>{row.label}</span>
          </SidebarMenuSubButton>
        ) : (
          <SidebarMenuSubButton
            isActive={active}
            render={<Link href={row.route} onClick={onNavigate} />}
            aria-current={active ? "page" : undefined}
          >
            <NavIcon name={row.icon} className={NAV_ICON} />
            <span>{row.label}</span>
          </SidebarMenuSubButton>
        )}
      </SidebarMenuSubItem>
    );
  }

  return (
    <SidebarMenuItem>
      {!hasPage(row.route) ? (
        <SidebarMenuButton
          isActive={active}
          tooltip={row.label}
          onClick={() => {
            comingSoon(row.label);
            onNavigate?.();
          }}
        >
          <NavIcon name={row.icon} className={NAV_ICON} />
          <span>{row.label}</span>
        </SidebarMenuButton>
      ) : (
        <SidebarMenuButton
          isActive={active}
          tooltip={row.label}
          render={<Link href={row.route} onClick={onNavigate} />}
          aria-current={active ? "page" : undefined}
        >
          <NavIcon name={row.icon} className={NAV_ICON} />
          <span>{row.label}</span>
        </SidebarMenuButton>
      )}
    </SidebarMenuItem>
  );
}

function ExpandableRow({
  row,
  isActive,
  onNavigate,
}: {
  row: NavRow;
  isActive: (route: string) => boolean;
  onNavigate?: () => void;
}) {
  const [open, setOpen] = useState(false);

  return (
    <SidebarMenuItem>
      <SidebarMenuButton
        tooltip={row.label}
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
      >
        <NavIcon name={row.icon} className={NAV_ICON} />
        <span className="flex-1 text-left truncate">{row.label}</span>
        <ChevronDown
          className={cn("size-4 shrink-0 transition-transform", open && "rotate-180")}
          aria-hidden="true"
        />
      </SidebarMenuButton>
      {open && (
        <SidebarMenuSub>
          {row.children.map((child) => (
            <Row
              key={child.menuId}
              row={child}
              isActive={isActive}
              onNavigate={onNavigate}
              nested
            />
          ))}
        </SidebarMenuSub>
      )}
    </SidebarMenuItem>
  );
}

/** Ten rows — the shape a learner's answer has. Sized to the rows so nothing moves when it lands. */
function NavSkeleton() {
  return (
    <SidebarGroup aria-hidden="true">
      <SidebarMenu>
        {Array.from({ length: 8 }, (_, row) => (
          <SidebarMenuItem key={row}>
            <SidebarMenuSkeleton showIcon />
          </SidebarMenuItem>
        ))}
      </SidebarMenu>
    </SidebarGroup>
  );
}

export function SidebarNav({ onNavigate }: Props) {
  const { navigation, canSeeMenu, isBatchScopedInstructor, isSkillOsMentor, isLoading } = useSession();
  const isSuperAdmin = canSeeMenu(MenuType.AdminDashboard);
  const isMentorPortal = !isSuperAdmin && (isBatchScopedInstructor || isSkillOsMentor);

  const isHiddenRow = (row: NavRow) =>
    row.route === "/code-studio" ||
    row.label === "Code Studio" ||
    row.menuId === MenuType.MyProfile ||
    row.route === "/profile" ||
    row.menuId === MenuType.InstituteGrading ||
    row.route === "/institute-admin/grading" ||
    (isSuperAdmin &&
      (row.menuId === MenuType.InstituteStudents || row.route === INSTITUTE_STUDENTS_PATH));

  const resolveRows = (rows: NavRow[]): NavRow[] =>
    rows
      .filter((row) => !isHiddenRow(row))
      .map((row) => ({
        ...row,
        route:
          isSuperAdmin && row.route === INSTITUTE_PROGRAMMES_PATH
            ? ADMIN_PROGRAMMES_PATH
            : isSuperAdmin && row.route === INSTITUTE_COURSES_PATH
              ? ADMIN_COURSES_PATH
              : isSuperAdmin && row.route === INSTITUTE_CONTESTS_PATH
                ? ADMIN_CONTESTS_PATH
                : isSuperAdmin && row.route === INSTITUTE_SUBMISSIONS_PATH
                  ? ADMIN_SUBMISSIONS_PATH
                  : isMentorPortal && row.route
                    ? toMentorPortalRoute(row.route)
                    : row.route,
        children: resolveRows(row.children),
      }));

  const resolvedNavigation = {
    portal: resolveRows(navigation.portal),
    console: navigation.console.map((group) => ({
      ...group,
      rows: resolveRows(group.rows),
    })),
    pinned: resolveRows(navigation.pinned),
  };

  const allRows = [
    ...resolvedNavigation.portal,
    ...resolvedNavigation.console.flatMap((group) => group.rows),
    ...resolvedNavigation.pinned,
  ];
  const routes = allRows
    .flatMap((row) => [row, ...row.children])
    .map((row) => row.route)
    .filter((route): route is string => route !== null);
  const isActive = useIsActive(routes);

  if (isLoading && allRows.length === 0) return <NavSkeleton />;

  const renderRow = (row: NavRow) =>
    row.children.length > 0 ? (
      <ExpandableRow
        key={row.menuId}
        row={row}
        isActive={isActive}
        onNavigate={onNavigate}
      />
    ) : (
      <Row
        key={row.menuId}
        row={row}
        isActive={isActive}
        onNavigate={onNavigate}
      />
    );

  const mainRows = [
    ...resolvedNavigation.portal,
    ...resolvedNavigation.console.flatMap((group) => group.rows),
  ];
  if (isSuperAdmin) {
    // Array.prototype.sort is stable, so unlisted rows keep their API order at the end.
    mainRows.sort((a, b) => superAdminRank(a) - superAdminRank(b));
  } else if (
    canSeeMenu(MenuType.LearnerDashboard) &&
    !mainRows.some((row) => row.menuId === MenuType.StudentSubmissions || row.route === STUDENT_SUBMISSIONS_PATH)
  ) {
    mainRows.push({
      menuId: MenuType.StudentSubmissions,
      label: "Submissions",
      icon: "FileText",
      route: STUDENT_SUBMISSIONS_PATH,
      children: [],
    });
  }

  return (
    <nav aria-label="Main" className="flex min-h-0 flex-1 flex-col">
      {mainRows.length > 0 && (
        <SidebarGroup>
          <SidebarGroupContent>
            <SidebarMenu>{mainRows.map(renderRow)}</SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      )}

      {resolvedNavigation.pinned.length > 0 && (
        <SidebarGroup className="mt-auto border-t border-white/15 bg-black/10 pt-3">
          <SidebarGroupContent>
            <SidebarMenu>{resolvedNavigation.pinned.map(renderRow)}</SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      )}

      {allRows.length === 0 && (
        <SidebarGroup>
          <p className="mt-2 rounded-xl border border-dashed border-white/25 px-4 py-6 text-center text-xs text-balance text-white/75">
            You don&rsquo;t have access to any screens yet.
          </p>
        </SidebarGroup>
      )}
    </nav>
  );
}
