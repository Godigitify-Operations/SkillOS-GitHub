"use client";

import { useState } from "react";
import Link from "next/link";
import { Loader2 } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Skeleton } from "@/components/ui/skeleton";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useLogout, useSession } from "@/lib/auth/use-session";
import { useMyProfile } from "@/features/account/data/queries";
import {
  STUDENT_LEADERBOARD_PATH,
  STUDENT_SETTINGS_PATH,
  STUDENT_SKILL_PASSPORT_PATH,
} from "@/lib/routes";

const STUDENT_MENU_LINKS = [
  { label: "Skill Passport", href: STUDENT_SKILL_PASSPORT_PATH },
  { label: "Account Settings", href: STUDENT_SETTINGS_PATH },
  { label: "Leaderboard", href: STUDENT_LEADERBOARD_PATH },
] as const;

/**
 * Student profile pill widget displayed in the top navigation bar.
 * Connects to the backend via `useSession` and `useMyProfile` to display the
 * signed-in user's name and a clean, spacious account dropdown.
 */
export function StudentProfilePill() {
  const { user, isPending } = useSession();
  const { data: profile, isLoading: isProfileLoading } = useMyProfile();
  const logout = useLogout();
  const [open, setOpen] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  const handleLogout = async (e: React.MouseEvent) => {
    e.preventDefault();
    if (isLoggingOut) return;
    setOpen(true);
    setIsLoggingOut(true);
    try {
      await logout();
    } catch {
      setIsLoggingOut(false);
    }
  };

  if (isPending && isProfileLoading) {
    return (
      <div className="flex items-center gap-1.5">
        <Skeleton className="size-9 rounded-full bg-[#D2DAFE]/60" />
      </div>
    );
  }

  const rawFallback =
    profile?.email?.split("@")[0] ||
    user?.userName?.split("@")[0] ||
    "";
  const firstFallbackPart = rawFallback.split(/[._-]/)[0];
  const parsedFallback = firstFallbackPart
    ? firstFallbackPart.charAt(0).toUpperCase() + firstFallbackPart.slice(1)
    : "Student";

  const name =
    profile?.fullName?.trim() ||
    (profile?.userName && !profile.userName.includes("@") ? profile.userName : null) ||
    (user?.userName && !user.userName.includes("@") ? user.userName : null) ||
    parsedFallback;

  const words = name
    .replace(/[^a-zA-Z\s]/g, " ")
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  const initials =
    words.length >= 2
      ? `${words[0][0]}${words[1][0]}`.toUpperCase()
      : (words[0]?.slice(0, 2) || "S").toUpperCase();

  return (
    <DropdownMenu
      modal={false}
      open={open || isLoggingOut}
      onOpenChange={(next) => {
        if (!isLoggingOut) setOpen(next);
      }}
    >
      <DropdownMenuTrigger
        suppressHydrationWarning
        className="group flex cursor-pointer items-center gap-1.5 rounded-full p-1 text-left transition-colors hover:bg-slate-100/80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3546CA]/30"
        aria-label="Student profile menu"
      >
        {/* User Initials Avatar */}
        <Avatar className="size-9 shadow-2xs ring-1 ring-[#D6DFFF]">
          <AvatarImage src={profile?.profileImageUrl ?? undefined} alt={name} />
          <AvatarFallback className="bg-[#364DD2] text-[12.5px] font-semibold tracking-wide text-white">
            {initials}
          </AvatarFallback>
        </Avatar>
        <svg
          viewBox="0 0 10 6"
          className="h-1.5 w-2.5 shrink-0 text-slate-500 transition-transform duration-150 group-hover:text-slate-900 group-aria-[expanded=true]:rotate-180"
          fill="currentColor"
          aria-hidden="true"
        >
          <path d="M0 0.5L5 5.5L10 0.5H0Z" />
        </svg>
      </DropdownMenuTrigger>

      <DropdownMenuContent
        align="end"
        sideOffset={8}
        className="w-60 overflow-hidden rounded-lg border border-indigo-100/90 bg-gradient-to-b from-white via-[#F7F8FF] to-[#EEF2FF]/70 p-0 shadow-lg"
      >
        <DropdownMenuGroup>
          <DropdownMenuLabel className="truncate border-b border-indigo-100/80 bg-gradient-to-r from-[#EEF2FF] via-[#F5F3FF] to-[#FFF1E6] px-6 py-4 text-[14px] font-semibold text-slate-800">
            {name}
          </DropdownMenuLabel>

          <div className="py-2">
            {STUDENT_MENU_LINKS.map((item) => (
              <DropdownMenuItem
                key={item.label}
                render={<Link href={item.href} />}
                className="cursor-pointer rounded-none px-6 py-2.5 text-[14px] font-normal text-slate-700 transition-colors hover:bg-gradient-to-r hover:from-[#EEF2FF] hover:to-transparent hover:text-[#3546CA] focus:bg-gradient-to-r focus:from-[#EEF2FF] focus:to-transparent focus:text-[#3546CA]"
              >
                {item.label}
              </DropdownMenuItem>
            ))}
          </div>
        </DropdownMenuGroup>

        <DropdownMenuSeparator className="mx-5 my-0 bg-indigo-100/80" />

        <div className="flex justify-center bg-gradient-to-r from-[#EEF2FF]/80 via-[#F5F3FF]/60 to-[#FFF4EB]/60 px-6 py-4">
          <DropdownMenuItem
            closeOnClick={false}
            disabled={isLoggingOut}
            onClick={(e) => void handleLogout(e)}
            className="w-full cursor-pointer justify-center gap-2 rounded-md border border-indigo-200/80 bg-white/90 px-6 py-2 text-[12px] font-semibold uppercase tracking-[0.12em] text-slate-700 transition-all hover:border-transparent hover:bg-gradient-to-r hover:from-[#364DD2] hover:to-indigo-500 hover:text-white focus:border-transparent focus:bg-gradient-to-r focus:from-[#364DD2] focus:to-indigo-500 focus:text-white disabled:cursor-not-allowed disabled:opacity-70"
          >
            {isLoggingOut && <Loader2 className="size-3.5 animate-spin" aria-hidden="true" />}
            {isLoggingOut ? "Logging out..." : "Logout"}
          </DropdownMenuItem>
        </div>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
