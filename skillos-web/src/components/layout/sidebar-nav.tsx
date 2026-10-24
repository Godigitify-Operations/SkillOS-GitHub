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
}

/**
 * `/admin` is a prefix of `/admin/users`, so a plain `startsWith` would light both rows at once.
 * A row is matched exactly when another visible row extends it — which is derived from the rows
 * themselves rather than from a flag somebody has to remember to set.
 */
function useIsActive(routes: string[]) {
  const pathname = usePathname();

  return (route: string) => {
    const isPrefixOfAnother = routes.some((other) => other !== route && other.startsWith(`${route}/`));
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
  const Icon = navIcon(row.icon);
  const active = hasPage(row.route) && isActive(row.route);
  const className = cn(
    NAV_ROW,
    active ? NAV_ROW_ACTIVE : NAV_ROW_IDLE,
    nested && "pl-11 text-[0.8125rem]",
  );

  const content = (
    <>
      {/* eslint-disable-next-line react-hooks/static-components -- `navIcon` is a pure lookup into
          a fixed, module-level icon table (see nav-icons.ts); it never fabricates a component, so
          the identity is stable across renders even though the compiler can't prove that through a
          function call. */}
      <Icon className={NAV_ICON} />
      <span className="flex-1 text-left">{row.label}</span>
    </>
  );

  // A row whose screen this build does not have is a <button>: a <Link> to a route with no page is
  // a 404 that reads as a broken app rather than an unfinished one.
  if (!hasPage(row.route)) {
    return (
      <button
        type="button"
        className={className}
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
}: {
  row: NavRow;
  isActive: (route: string) => boolean;
  onNavigate?: () => void;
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
        className={cn(NAV_ROW, NAV_ROW_IDLE)}
      >
        {/* eslint-disable-next-line react-hooks/static-components -- see the disable comment in
            Row above; same pure lookup, same reason. */}
        <Icon className={NAV_ICON} />
        <span className="flex-1 text-left">{row.label}</span>
        <ChevronDown
          className={cn("size-4 shrink-0 transition-transform", open && "rotate-180")}
          aria-hidden="true"
        />
      </button>
      <div id={panelId} hidden={!open} className="mt-1 flex flex-col gap-1">
        {row.children.map((child) => (
          <Row key={child.menuId} row={child} isActive={isActive} onNavigate={onNavigate} nested />
        ))}
      </div>
    </div>
  );
}

/** Ten rows — the shape a learner's answer has. Sized to the rows so nothing moves when it lands. */
function NavSkeleton() {
  return (
    <div className="flex min-h-0 flex-1 flex-col gap-1 px-3 pb-4" aria-hidden="true">
      {Array.from({ length: 10 }, (_, row) => (
        <Skeleton key={row} className="h-10 rounded-lg" />
      ))}
    </div>
  );
}

export function SidebarNav({ onNavigate }: Props) {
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

  if (isLoading) return <NavSkeleton />;

  const renderRow = (row: NavRow) =>
    row.children.length > 0 ? (
      <ExpandableRow key={row.menuId} row={row} isActive={isActive} onNavigate={onNavigate} />
    ) : (
      <Row key={row.menuId} row={row} isActive={isActive} onNavigate={onNavigate} />
    );

  return (
    <nav aria-label="Main" className="flex min-h-0 flex-1 flex-col gap-5 overflow-y-auto px-3 pb-4">
      {navigation.portal.length > 0 && (
        <div className="flex flex-col gap-1">{navigation.portal.map(renderRow)}</div>
      )}

      {navigation.console.map((group) => (
        <div
          key={group.moduleId}
          role="group"
          aria-labelledby={`nav-heading-${group.moduleId}`}
          className="flex flex-col gap-1"
        >
          {/*
            `id` + `aria-labelledby` rather than a bare heading: the rows are a group, and without
            the association a screen reader reads a run of links with no idea which module they
            belong to. `<nav>` above carries the one accessible name for the whole column.
          */}
          <h2
            id={`nav-heading-${group.moduleId}`}
            className="px-3 pt-1 pb-1 text-[0.6875rem] font-bold tracking-[0.06em] text-muted-foreground uppercase"
          >
            {group.label}
          </h2>
          {group.rows.map(renderRow)}
        </div>
      ))}

      {navigation.pinned.length > 0 && (
        <div className="mt-auto flex flex-col gap-1 border-t border-border/70 pt-4">
          {navigation.pinned.map(renderRow)}
        </div>
      )}

      {/*
        Reachable, holding nothing. Not hypothetical: it is what a brand-new role looks like, and an
        empty column inside a working shell reads as a page that failed to load. This says which of
        the two it is.
      */}
      {allRows.length === 0 && (
        <p className="mt-2 rounded-xl border border-dashed border-border px-4 py-6 text-center text-xs text-balance text-muted-foreground">
          You don&rsquo;t have access to any screens yet.
        </p>
      )}
    </nav>
  );
}
