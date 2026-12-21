"use client";

import { usePathname } from "next/navigation";
import { Bell, Landmark, MoreVertical } from "lucide-react";
import { comingSoon } from "@/lib/coming-soon";
import { useSession } from "@/lib/auth/use-session";
import { useMyProfile } from "@/features/account/data/queries";
import { useInstituteBatches } from "@/features/institute-students/data/queries";
import { INSTITUTE_ADMIN_PATH } from "@/lib/routes";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Skeleton } from "@/components/ui/skeleton";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { AccountMenuItems } from "./account-menu";
import { AppSidebar } from "./app-sidebar";
import { MobileNav } from "./mobile-nav";
import { TopbarIconButton, TopbarSearch, TopbarShell } from "./topbar-parts";
import { getInitials } from "@/lib/initials";

/**
 * The topbar matching Figma node #338:5857:
 * - Search bar with #EEF1F8 background and 12px radius (#338:5858)
 * - Notification button with red indicator dot (#338:5865)
 * - User profile identity block: 48px avatar, Name, Email, and 3-dots trigger (#338:5873)
 */
export function Topbar() {
  return (
    <TopbarShell>
      <div className="flex items-center gap-3 lg:hidden">
        <MobileNav sidebar={AppSidebar} />
      </div>

      <InstitutePill />

      <TopbarSearch
        placeholder="Search"
        ariaLabel="Search"
      />

      <div className="flex shrink-0 items-center gap-2 sm:gap-4 lg:gap-6">
        <NotificationsButton />
        <AccountMenu />
      </div>
    </TopbarShell>
  );
}

/* ---------------------------------------------------------------- controls */

function NotificationsButton() {
  return (
    <TopbarIconButton
      label="Notifications"
      icon={Bell}
      unread={1}
      onClick={() => comingSoon("Notifications")}
    />
  );
}

/**
 * The signed-in admin's institute, shown only in the Institute Admin portal (audit §8 D3, Figma
 * `1357:148`: 242x50, r12, #E9F3FF fill, 1px brand border, SemiBold 16 brand text).
 *
 * Read-only today. The name comes from the institute-batches endpoint, which already resolves the
 * caller's institute, so no extra API is needed. It renders nothing until the name is known rather
 * than flashing a placeholder.
 */
function InstitutePill() {
  const pathname = usePathname();
  const isInstitutePortal = pathname?.startsWith(INSTITUTE_ADMIN_PATH) ?? false;
  const { data } = useInstituteBatches({ enabled: isInstitutePortal });
  const name = data?.universityName;

  if (!isInstitutePortal || !name) return null;

  return (
    <div
      className="hidden md:inline-flex h-[50px] max-w-[242px] shrink-0 items-center gap-2.5 rounded-xl border border-brand bg-[#E9F3FF] px-4 text-base font-semibold text-brand"
      title={name}
    >
      <Landmark className="size-5 shrink-0" strokeWidth={1.75} aria-hidden="true" />
      <span className="truncate">{name}</span>
    </div>
  );
}

/* ----------------------------------------------------------- account menu */

/**
 * AccountMenu matching Figma node #338:5873:
 * - 48x48 avatar with #D2DAFE background
 * - Identity: Name (SemiBold 12px) + Email (Regular 12px #9A9A9A)
 * - More options icon (3 vertical dots)
 */
function AccountMenu() {
  const { user, isPending } = useSession();
  const { data: profile } = useMyProfile();

  if (isPending) {
    return (
      <div className="flex min-w-0 flex-1 items-center gap-3">
        <Skeleton className="size-12 rounded-full" />
        <div className="hidden sm:flex flex-col gap-1">
          <Skeleton className="h-3.5 w-20" />
          <Skeleton className="h-3 w-28" />
        </div>
      </div>
    );
  }

  const email = profile?.email ?? user?.userName ?? "";
  const rawName = profile?.fullName?.trim() || user?.userName || profile?.userName || "User";
  const name = rawName;
  const showEmail = Boolean(email) && email.toLowerCase() !== name.toLowerCase();

  return (
    <DropdownMenu modal={false}>
      <DropdownMenuTrigger
        openOnHover
        delay={150}
        closeDelay={250}
        aria-label="Your account"
        className="group flex items-center gap-2 sm:gap-3.5 rounded-xl py-1 px-1 sm:px-1.5 text-left transition-colors hover:bg-slate-200/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2F49E2]/40 cursor-pointer"
      >
        {/* 48x48 Avatar matching Figma node #338:5875 */}
        <Avatar className="size-10 sm:size-12 shrink-0 ring-2 ring-white/80 shadow-2xs">
          <AvatarImage src={profile?.profileImageUrl ?? undefined} alt={name} />
          <AvatarFallback className="bg-[#D2DAFE] text-xs sm:text-sm font-bold text-[#2F49E2]">
            {getInitials(name)}
          </AvatarFallback>
        </Avatar>

        {/* Identity column matching Figma node #338:5881 */}
        <div className="hidden sm:flex flex-col text-left">
          <span className="text-xs font-semibold text-[#1E1E1E] leading-tight line-clamp-1 font-sans">
            {name}
          </span>
          {showEmail && (
            <span className="text-[11px] text-[#9A9A9A] leading-tight line-clamp-1 font-sans">
              {email}
            </span>
          )}
        </div>

        {/* 3-dots icon matching Figma node #338:5884 */}
        <MoreVertical className="size-5 text-[#9A9A9A] transition-colors group-hover:text-[#1E1E1E] shrink-0" />
      </DropdownMenuTrigger>

      <DropdownMenuContent align="end" sideOffset={10} className="w-64 rounded-xl p-2 shadow-lg bg-white border border-slate-200/80">
        <AccountMenuItems name={name} />
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

