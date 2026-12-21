"use client";

import Link from "next/link";
import { Award, LogOut, User, UserCog, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { comingSoon } from "@/lib/coming-soon";
import { useLogout } from "@/lib/auth/use-session";
import {
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu";
import { STUDENT_SETTINGS_PATH, STUDENT_SKILL_PASSPORT_PATH } from "@/lib/routes";
import { NAV_ICON, NAV_ROW, NAV_ROW_IDLE } from "./nav-row";

/**
 * The account menu's rows, and the component that draws them.
 *
 * One list, rendered by two triggers: the avatar in the topbar (which opens on hover) and the
 * profile block at the foot of the sidebar (which opens on click). They are the same menu as far as
 * a user is concerned, so they are the same list here — the alternative is two menus that agree
 * today and quietly disagree the first time a row is added to one of them.
 *
 * The rows are drawn with `nav-row.ts`, the same constants the sidebar uses, so a menu item and a
 * nav row are the same object at the same size in the same colours. Left on the dropdown
 * primitive's defaults they are not: 16px icons against the sidebar's 20px, half the vertical
 * padding, a tighter icon gap and `bg-accent` on hover where the rest of the portal uses `bg-muted`.
 *
 * `ready` gates a row exactly as it does in `app-nav.ts`, and for the same reason: none of these
 * screens exists yet, and a `<Link>` to a route with no page is a 404 that reads as a broken
 * app rather than an unfinished one. A row with `ready: false` is a `<button>` that says so. Flip
 * the flag when the screen lands and it becomes a real link with no other change.
 *
 * Log out is not in the list. It is not a destination, it does not get a `ready` flag, and it is the
 * one row whose position is fixed — last, below a separator, in the destructive colour.
 */

interface AccountMenuItem {
  label: string;
  /** Where the screen WILL live. Only followed when `ready`. */
  href: string;
  icon: LucideIcon;
  ready: boolean;
}

export const ACCOUNT_MENU_ITEMS: readonly AccountMenuItem[] = [
  { label: "Account Centre", href: "/account", icon: UserCog, ready: false },
  { label: "View Profile", href: "/profile", icon: User, ready: false },
] as const;

const STUDENT_ACCOUNT_ITEM: AccountMenuItem = {
  label: "Account Centre",
  href: STUDENT_SETTINGS_PATH,
  icon: UserCog,
  ready: true,
};

const STUDENT_PASSPORT_ITEM: AccountMenuItem = {
  label: "Skill Passport",
  href: STUDENT_SKILL_PASSPORT_PATH,
  icon: Award,
  ready: true,
};

/**
 * The menu's contents, without the trigger or the popup around them — those belong to whoever is
 * placing the menu, because the two placements need different anchoring and different open gestures.
 *
 * `name` draws the header. Omitted, it is left off entirely rather than rendered with a placeholder:
 * the sidebar already shows the name an inch below its own trigger, and repeating it is noise.
 *
 * The `<DropdownMenuGroup>` is load-bearing rather than tidiness. `DropdownMenuLabel` is Base UI's
 * `Menu.GroupLabel`, which throws "MenuGroupContext is missing" the moment it renders outside a
 * group. It labels the three rows above the separator, so they belong inside it with it — and the
 * rule under the header is a border rather than a `<DropdownMenuSeparator>`, which would put a
 * non-item between a group's label and the items it names.
 */
export function AccountMenuItems({
  name,
  onNavigate,
  isStudent = false,
}: {
  name?: string;
  onNavigate?: () => void;
  isStudent?: boolean;
}) {
  const logout = useLogout();
  const items = isStudent
    ? ACCOUNT_MENU_ITEMS.map((item) => {
        if (item.href === "/account") return STUDENT_ACCOUNT_ITEM;
        if (item.href === "/profile") return STUDENT_PASSPORT_ITEM;
        return item;
      })
    : ACCOUNT_MENU_ITEMS;

  return (
    <>
      <DropdownMenuGroup>
        {name && (
          <DropdownMenuLabel className="mb-1 border-b px-3 pt-1 pb-2.5 font-normal">
            <span className="block text-xs text-muted-foreground">Signed in as</span>
            {/* `truncate`, because this is an email address and the popup is a fixed width. */}
            <span className="block truncate text-sm font-medium text-foreground">{name}</span>
          </DropdownMenuLabel>
        )}

        {items.map((item) => {
          const Icon = item.icon;
          const inner = (
            <>
              <Icon className={NAV_ICON} />
              {item.label}
            </>
          );

          return item.ready ? (
            <DropdownMenuItem
              key={item.label}
              className={cn(NAV_ROW, NAV_ROW_IDLE)}
              onClick={onNavigate}
              render={<Link href={item.href} />}
            >
              {inner}
            </DropdownMenuItem>
          ) : (
            <DropdownMenuItem
              key={item.label}
              className={cn(NAV_ROW, NAV_ROW_IDLE)}
              onClick={() => {
                comingSoon(item.label);
                onNavigate?.();
              }}
            >
              {inner}
            </DropdownMenuItem>
          );
        })}
      </DropdownMenuGroup>

      <DropdownMenuSeparator className="mx-1 my-1.5" />

      {/*
        `variant="destructive"` rather than red classes of our own, and it is not interchangeable
        with them. The item's base styles carry a rule that repaints every descendant on highlight
        UNLESS the item is destructive — so a hand-rolled red row keeps its red label and loses its
        red icon the moment you arrow onto it. The variant is what excludes it from that rule; it
        also supplies the idle colour and the tinted highlight, so only the geometry comes from
        NAV_ROW here.
      */}
      <DropdownMenuItem
        variant="destructive"
        className={NAV_ROW}
        onClick={() => void logout()}
      >
        <LogOut className={NAV_ICON} />
        Log out
      </DropdownMenuItem>
    </>
  );
}
