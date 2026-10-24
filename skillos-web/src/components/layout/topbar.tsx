"use client";

import { Bell } from "lucide-react";
import { comingSoon } from "@/lib/coming-soon";
import { useSession } from "@/lib/auth/use-session";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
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

/**
 * The topbar every signed-in screen shares: search, notifications, avatar.
 *
 * The bar itself — the sticky `--canvas` header, the search field and its ⌘K chip, the round icon
 * controls and their unread badges — lives in `topbar-parts.tsx`.
 * What is left here is what belongs to *this* product: which controls, what the search is for,
 * and whose avatar opens which menu. See that file for why the split exists.
 *
 * Search and notifications have nothing behind them yet. They are rendered because the design has them and
 * because their absence would change the layout of every screen later — but each one says so when
 * clicked rather than doing nothing, which is the failure that gets mistaken for a bug.
 */
export function Topbar() {
  return (
    <TopbarShell>
      <MobileNav sidebar={AppSidebar} />

      <TopbarSearch
        placeholder="Search SkillOS..."
        ariaLabel="Search SkillOS"
      />

      {/*
        `ml-auto` is what pins this group to the right edge, and it is not decorative. The search
        beside it is `flex-1` with a `max-w`, so once it stops growing the leftover space in the
        row has nowhere to go but the end — which left these three sitting in the middle of the
        bar with a stretch of empty page after them. `ml-auto` hands that leftover space to this
        element's left margin instead. (`justify-between` would do it too, and would also shove
        the mobile menu button away from the search box.)
      */}
      <div className="ml-auto flex shrink-0 items-center gap-1 sm:gap-2 lg:gap-4">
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
      unread={0}
      onClick={() => comingSoon("Notifications")}
    />
  );
}

/* ----------------------------------------------------------- account menu */

/**
 * The avatar, and the account menu behind it.
 *
 * **Opens on hover** — `openOnHover` with a short `delay`, which Base UI's menu supports natively,
 * so there is no controlled `open` state to keep in step and no timers to clear on unmount. The
 * delay is what makes it usable rather than twitchy: the avatar sits at the end of a row of
 * controls, and without it the menu flies open every time the pointer crosses on its way to the
 * bell. `closeDelay` covers the opposite trip — the gap between the avatar and the popup below it
 * is dead space the pointer has to cross, and closing the instant it leaves the trigger makes the
 * menu impossible to reach.
 *
 * Hover is an addition, not a replacement: the trigger is still a button, so click and Enter open
 * it too. That matters for touch, where there is no hover at all, and for keyboard users.
 *
 * `modal={false}` because a hover menu must not lock page scroll — the default `true` is right for
 * a menu you deliberately clicked into and wrong for one you can open by passing over it.
 */
function AccountMenu() {
  const { user, isPending } = useSession();

  if (isPending) {
    return <Skeleton className="size-9 rounded-full lg:size-10" />;
  }

  return (
    <DropdownMenu modal={false}>
      <DropdownMenuTrigger
        openOnHover
        delay={150}
        closeDelay={250}
        aria-label="Your account"
        className="rounded-full ring-offset-2 ring-offset-canvas focus-visible:ring-3 focus-visible:ring-ring/50 data-popup-open:ring-3 data-popup-open:ring-ring/50"
      >
        <Avatar className="size-9 lg:size-10">
          <AvatarFallback className="text-xs">{initials(user?.userName)}</AvatarFallback>
        </Avatar>
      </DropdownMenuTrigger>

      {/* The width is not decoration: `DropdownMenuContent` defaults to `w-(--anchor-width)`, which
          for a 40px avatar is a 40px menu. `rounded-xl` to match the cards on the page underneath —
          the primitive's default `rounded-lg` is a step tighter than everything around it. */}
      <DropdownMenuContent align="end" sideOffset={10} className="w-64 rounded-xl p-2 shadow-lg">
        <AccountMenuItems name={user?.userName} />
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

/** Two letters for the avatar until profile photos exist. */
function initials(name: string | undefined) {
  return (name ?? "?").slice(0, 2).toUpperCase();
}
