"use client";

import { Avatar, AvatarFallback } from "@/components/ui/avatar";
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
 * The profile block at the foot of the sidebar — a tinted card in the redesign, not a bare row.
 *
 * The tint is the same `--brand-tint` the active nav row wears, and that is the point: it is the
 * second "this is you / you are here" surface on the column, so it belongs to the same family
 * rather than being a third treatment.
 *
 * The name comes from `GET /api/auth/me/permissions` (already loaded for the sidebar); the email
 * from `GET /api/auth/me`. No photograph yet — the avatar falls back to initials.
 *
 * The menu is the topbar's — see `account-menu.tsx`. Click, not hover, unlike the avatar up there:
 * this trigger is a full-width row at the very bottom of the sidebar, and a menu that opened
 * whenever the pointer landed on it on its way to Settings would be an ambush.
 */
export function SidebarUser() {
  const { user, isLoading } = useSession();
  const { data: profile } = useMyProfile();

  if (isLoading) {
    return (
      <div className="mx-3 mb-3 flex items-center gap-3 rounded-xl bg-brand-tint/60 p-3">
        <Skeleton className="size-10 shrink-0 rounded-full" />
        <div className="flex flex-1 flex-col gap-1.5">
          <Skeleton className="h-3.5 w-24" />
          <Skeleton className="h-3 w-32" />
        </div>
      </div>
    );
  }

  const email = profile?.email ?? "";
  const name = profile?.fullName?.trim() || user?.userName || "Learner";
  const showEmail = Boolean(email) && email.toLowerCase() !== name.toLowerCase();

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        className="mx-3 mb-3 flex w-[calc(100%-1.5rem)] items-center gap-3 rounded-xl bg-brand-tint p-3 text-left transition-opacity hover:opacity-85 focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:outline-none"
        aria-label="Account menu"
      >
        <Avatar className="size-10 shrink-0">
          <AvatarFallback className="text-xs">{name.slice(0, 2).toUpperCase()}</AvatarFallback>
        </Avatar>
        <div className="flex min-w-0 flex-col">
          <span className="truncate text-sm font-bold text-foreground">{name}</span>
          {showEmail && (
            <span className="truncate text-xs text-muted-foreground">
              {email}
            </span>
          )}
        </div>
      </DropdownMenuTrigger>

      {/* `side="top"`: the trigger is pinned to the bottom of the viewport, so a menu below it has
          nowhere to go. */}
      <DropdownMenuContent
        align="start"
        side="top"
        sideOffset={6}
        className="w-64 rounded-xl p-2 shadow-lg"
      >
        <AccountMenuItems />
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
