"use client";

import Link from "next/link";
import Image from "next/image";
import {
  Sidebar,
  SidebarContent,
  SidebarHeader,
  SidebarRail,
  useSidebar,
} from "@/components/ui/sidebar";
import { HOME_PATH } from "@/lib/routes";
import { cn } from "@/lib/utils";
import { SidebarNav } from "./sidebar-nav";

function BrandHeader({
  onNavigate,
  allowCollapseMark = true,
}: {
  onNavigate?: () => void;
  allowCollapseMark?: boolean;
}) {
  const { state } = useSidebar();
  const collapsed = state === "collapsed" && allowCollapseMark;

  return (
    <div
      className={cn(
        "flex h-[72px] shrink-0 items-center border-b border-white/15 lg:h-[84px]",
        collapsed ? "justify-center px-2" : "px-6",
      )}
    >
      <Link href={HOME_PATH} onClick={onNavigate} aria-label="techlearns™ — home">
        {collapsed ? (
          <div className="flex size-10 items-center justify-center rounded-xl bg-white/15 ring-1 ring-white/20 transition-colors hover:bg-white/20">
            <Image
              src="/logo/techlearns-single.png"
              alt="techlearns™"
              width={24}
              height={24}
              priority
              className="size-6 object-contain"
            />
          </div>
        ) : (
          <Image
            src="/logo/Techlearns_Logo_white.png"
            alt="techlearns™ Corporate Experience Learning"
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
      <div className="flex h-full min-h-0 flex-col bg-gradient-to-b from-[#3346C9] via-[#2D41C2] to-[#2638B0] text-white">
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
