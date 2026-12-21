"use client";

import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import {
  Sidebar,
  SidebarContent,
  SidebarHeader,
  SidebarRail,
  useSidebar,
} from "@/components/ui/sidebar";
import { useSession } from "@/lib/auth/use-session";
import { ADMIN_PATH, HOME_PATH, INSTITUTE_ADMIN_PATH } from "@/lib/routes";
import { MenuType, PermissionType } from "@/services/types/enums";
import { cn } from "@/lib/utils";
import { hasPage } from "./implemented-routes";
import { SidebarNav } from "./sidebar-nav";

function usePortalHomePath(): string {
  const pathname = usePathname();
  const { can, navigation, user } = useSession();

  if (user) {
    if (can(MenuType.AdminDashboard, PermissionType.View)) {
      return ADMIN_PATH;
    }

    if (
      can(MenuType.InstituteDashboard, PermissionType.View) ||
      pathname?.startsWith(INSTITUTE_ADMIN_PATH)
    ) {
      return INSTITUTE_ADMIN_PATH;
    }

    const consoleRoute = navigation.console
      .flatMap((group) => group.rows)
      .find((row) => hasPage(row.route))?.route;
    if (consoleRoute) {
      return consoleRoute;
    }

    return HOME_PATH;
  }

  if (pathname?.startsWith(ADMIN_PATH)) {
    return ADMIN_PATH;
  }
  if (pathname?.startsWith(INSTITUTE_ADMIN_PATH)) {
    return INSTITUTE_ADMIN_PATH;
  }
  return HOME_PATH;
}

function BrandHeader({
  onNavigate,
  allowCollapseMark = true,
}: {
  onNavigate?: () => void;
  allowCollapseMark?: boolean;
}) {
  const { state } = useSidebar();
  const homeHref = usePortalHomePath();
  const collapsed = state === "collapsed" && allowCollapseMark;

  return (
    <div
      className={cn(
        "flex h-[72px] shrink-0 items-center border-b border-white/15 lg:h-[84px]",
        collapsed ? "justify-center px-2" : "px-6",
      )}
    >
      <Link href={homeHref} onClick={onNavigate} aria-label="SkillOS — home">
        {collapsed ? (
          <div className="flex size-10 items-center justify-center rounded-xl bg-white/15 ring-1 ring-white/20 transition-colors hover:bg-white/20">
            <Image
              src="/brand/skillos-mark.svg"
              alt="SkillOS"
              width={24}
              height={24}
              priority
              className="size-6 object-contain"
            />
          </div>
        ) : (
          <Image
            src="/brand/skillos-logo-dark.svg"
            alt="SkillOS"
            width={210}
            height={44}
            priority
            className="h-11 w-auto object-contain"
            style={{ width: "auto" }}
          />
        )}
      </Link>
    </div>
  );
}

/**
 * The portal sidebar built on shadcn `Sidebar` (`collapsible="icon"`),
 * preserving the `#F9F9F9` surface, `#2F49E2` active pills, and Figma brand header.
 */
export function AppSidebar({ onNavigate }: { onNavigate?: () => void }) {
  // MobileNav renders AppSidebar inside its own Sheet with `onNavigate`.
  if (onNavigate) {
    return (
      <div className="flex h-full min-h-0 flex-col bg-brand text-white">
        <BrandHeader onNavigate={onNavigate} allowCollapseMark={false} />
        <div className="flex min-h-0 flex-1 flex-col overflow-y-auto">
          <SidebarNav onNavigate={onNavigate} />
        </div>
      </div>
    );
  }

  return (
    <Sidebar collapsible="icon">
      <SidebarHeader className="p-0">
        <BrandHeader />
      </SidebarHeader>
      <SidebarContent>
        <SidebarNav />
      </SidebarContent>
      <SidebarRail />
    </Sidebar>
  );
}
