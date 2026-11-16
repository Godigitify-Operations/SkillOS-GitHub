"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronDown } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { comingSoon } from "@/lib/coming-soon";
import { useSession } from "@/lib/auth/use-session";
import type { NavRow } from "@/lib/auth/navigation";
import { cn } from "@/lib/utils";
import { NAV_ICON, NAV_ROW, NAV_ROW_ACTIVE, NAV_ROW_IDLE } from "./nav-row";
import { hasPage } from "./implemented-routes";
import { navIcon } from "./nav-icons";

/**
 * The sidebar's rows — rendered once in the desktop column and again inside the mobile sheet, which
 * is why this is its own file rather than part of either.
 *
 * **Every row comes from `GET /api/users/me/permissions`.** There is no list of screens in this
 * repository any more: the API returns the menus this user holds, each with its label, icon, route,
 * order and section, and this file draws them. Granting a menu adds a row for that user on their
 * next session, with no deploy; revoking one takes it away.
 *
 * Two things are still decided here, because the server cannot know them:
 *   - whether a page exists at a route (`implemented-routes.ts`),
 *   - which icon component a seeded icon name means (`nav-icons.ts`).
 */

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
  collapsed = false,
}: {
  row: NavRow;
  isActive: (route: string) => boolean;
  onNavigate?: () => void;
  nested?: boolean;
  collapsed?: boolean;
}) {
  const Icon = navIcon(row.icon);
  const active = hasPage(row.route) && isActive(row.route);
  const className = cn(
    NAV_ROW,
    active ? NAV_ROW_ACTIVE : NAV_ROW_IDLE,
    nested && "pl-11 text-[0.8125rem]",
    collapsed && "justify-center px-0 size-10"
  );

  const content = (
    <>
      <Icon className={NAV_ICON} />
      {!collapsed && <span className="flex-1 text-left truncate">{row.label}</span>}
    </>
  );

  // A row whose screen this build does not have is a <button>: a <Link> to a route with no page is
  // a 404 that reads as a broken app rather than an unfinished one.
  if (!hasPage(row.route)) {
    return (
      <button
        type="button"
        className={className}
        title={collapsed ? row.label : undefined}
        onClick={() => {
          comingSoon(row.label);
          onNavigate?.();
        }}
      >
        {content}
      </button>
    );
  }

  return (
    <Link
      href={row.route}
      onClick={onNavigate}
      title={collapsed ? row.label : undefined}
      aria-current={active ? "page" : undefined}
      className={className}
    >
      {content}
    </Link>
  );
}

function ExpandableRow({
  row,
  isActive,
  onNavigate,
  collapsed = false,
}: {
  row: NavRow;
  isActive: (route: string) => boolean;
  onNavigate?: () => void;
  collapsed?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const Icon = navIcon(row.icon);
  const panelId = `nav-group-${row.menuId}`;

  return (
    <div className="flex flex-col">
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
        aria-controls={panelId}
        title={collapsed ? row.label : undefined}
        className={cn(NAV_ROW, NAV_ROW_IDLE, collapsed && "justify-center px-0 size-10")}
      >
        <Icon className={NAV_ICON} />
        {!collapsed && <span className="flex-1 text-left truncate">{row.label}</span>}
        {!collapsed && (
          <ChevronDown
            className={cn("size-4 shrink-0 transition-transform", open && "rotate-180")}
            aria-hidden="true"
          />
        )}
      </button>
      {!collapsed && (
        <div id={panelId} hidden={!open} className="mt-1 flex flex-col gap-1">
          {row.children.map((child) => (
            <Row
              key={child.menuId}
              row={child}
              isActive={isActive}
              onNavigate={onNavigate}
              nested
            />
          ))}
        </div>
      )}
    </div>
  );
}

/** Ten rows — the shape a learner's answer has. Sized to the rows so nothing moves when it lands. */
function NavSkeleton({ collapsed = false }: { collapsed?: boolean }) {
  return (
    <div
      className={cn("flex min-h-0 flex-1 flex-col gap-1 pb-4", collapsed ? "px-1" : "px-3")}
      aria-hidden="true"
    >
      {Array.from({ length: 8 }, (_, row) => (
        <Skeleton
          key={row}
          className={cn(collapsed ? "size-10 rounded-xl" : "h-10 rounded-lg")}
        />
      ))}
    </div>
  );
}

export function SidebarNav({ onNavigate, collapsed = false }: Props) {
  const { navigation, isLoading } = useSession();

  const allRows = [
    ...navigation.portal,
    ...navigation.console.flatMap((group) => group.rows),
    ...navigation.pinned,
  ];
  const routes = allRows
    .flatMap((row) => [row, ...row.children])
    .map((row) => row.route)
    .filter((route): route is string => route !== null);
  const isActive = useIsActive(routes);

  if (isLoading) return <NavSkeleton collapsed={collapsed} />;

  const renderRow = (row: NavRow) =>
    row.children.length > 0 ? (
      <ExpandableRow
        key={row.menuId}
        row={row}
        isActive={isActive}
        onNavigate={onNavigate}
        collapsed={collapsed}
      />
    ) : (
      <Row
        key={row.menuId}
        row={row}
        isActive={isActive}
        onNavigate={onNavigate}
        collapsed={collapsed}
      />
    );

  return (
    <nav
      aria-label="Main"
      className={cn(
        "flex min-h-0 flex-1 flex-col gap-5 overflow-y-auto pb-4",
        collapsed ? "items-center px-1" : "px-3"
      )}
    >
      {navigation.portal.length > 0 && (
        <div className="flex flex-col gap-1 w-full">{navigation.portal.map(renderRow)}</div>
      )}

      {navigation.console.map((group) => (
        <div
          key={group.moduleId}
          role="group"
          aria-labelledby={`nav-heading-${group.moduleId}`}
          className="flex flex-col gap-1 w-full"
        >
          {!collapsed && (
            <h2
              id={`nav-heading-${group.moduleId}`}
              className="px-3 pt-1 pb-1 text-[0.6875rem] font-bold tracking-[0.06em] text-muted-foreground uppercase"
            >
              {group.label}
            </h2>
          )}
          {group.rows.map(renderRow)}
        </div>
      ))}

      {navigation.pinned.length > 0 && (
        <div className="mt-auto flex flex-col gap-1 border-t border-border/70 pt-4 w-full">
          {navigation.pinned.map(renderRow)}
        </div>
      )}

      {allRows.length === 0 && !collapsed && (
        <p className="mt-2 rounded-xl border border-dashed border-border px-4 py-6 text-center text-xs text-balance text-muted-foreground">
          You don&rsquo;t have access to any screens yet.
        </p>
      )}
    </nav>
  );
}
