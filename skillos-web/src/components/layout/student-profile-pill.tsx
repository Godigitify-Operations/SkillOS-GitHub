"use client";

import { User, MoreVertical } from "lucide-react";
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
      <div className="flex items-center gap-3">
        <Skeleton className="size-11 rounded-full bg-[#D2DAFE]/60" />
        <div className="hidden flex-col gap-1.5 sm:flex">
          <Skeleton className="h-3.5 w-20" />
          <Skeleton className="h-3 w-28" />
        </div>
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

  const email =
    profile?.email ||
    (user?.userName?.includes("@") ? user.userName : "") ||
    profile?.userName ||
    "";

  return (
    <DropdownMenu modal={false}>
      <DropdownMenuTrigger
        suppressHydrationWarning
        className="group flex items-center gap-3 rounded-xl p-1 text-left transition-colors hover:bg-slate-100/80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3546CA]/30 cursor-pointer"
        aria-label="Student profile menu"
      >
        {/* Soft Blue Avatar Circle */}
        <Avatar className="size-11 shadow-2xs">
          <AvatarImage src={profile?.profileImageUrl ?? undefined} alt={name} />
          <AvatarFallback className="bg-[#D2DAFE] text-[#3546CA]">
            <User className="size-5" />
          </AvatarFallback>
        </Avatar>
        <div className="hidden flex-col text-left sm:flex max-w-[160px]">
          <span className="text-xs font-bold text-slate-900 leading-tight truncate">{name}</span>
          <span className="text-[11px] font-medium text-slate-700 leading-tight truncate">{email || "No email"}</span>
        </div>
        <div className="p-1 text-slate-600 transition-colors group-hover:text-slate-900">
          <MoreVertical className="size-4" />
        </div>
      </DropdownMenuTrigger>

      <DropdownMenuContent
        align="end"
        sideOffset={8}
        className="w-64 rounded-xl border border-slate-200/80 bg-white p-2 shadow-lg"
      >
        <AccountMenuItems name={name} isStudent />
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
