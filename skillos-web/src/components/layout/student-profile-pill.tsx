"use client";

import { User } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Skeleton } from "@/components/ui/skeleton";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useSession } from "@/lib/auth/use-session";
import { useMyProfile } from "@/features/account/data/queries";
import { AccountMenuItems } from "./account-menu";

/**
 * Student profile pill widget displayed in the top navigation bar.
 * Connects to the backend via `useSession` and `useMyProfile` to display the
 * signed-in user's full name and email, with an account menu dropdown.
 */
export function StudentProfilePill() {
  const { user, isPending } = useSession();
  const { data: profile, isLoading: isProfileLoading } = useMyProfile();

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

  return (
    <DropdownMenu modal={false}>
      <DropdownMenuTrigger
        suppressHydrationWarning
        className="group flex cursor-pointer items-center gap-1.5 rounded-full p-1 text-left transition-colors hover:bg-slate-100/80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3546CA]/30"
        aria-label="Student profile menu"
      >
        {/* Soft Blue Avatar Circle */}
        <Avatar className="size-9 shadow-2xs">
          <AvatarImage src={profile?.profileImageUrl ?? undefined} alt={name} />
          <AvatarFallback className="bg-[#D2DAFE] text-[#3546CA]">
            <User className="size-4" />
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
        className="w-64 rounded-xl border border-slate-200/80 bg-white p-2 shadow-lg"
      >
        <AccountMenuItems name={name} />
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
