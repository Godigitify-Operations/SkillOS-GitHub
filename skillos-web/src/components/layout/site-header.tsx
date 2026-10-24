"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowUpRight, LayoutDashboard, Menu, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { comingSoon } from "@/lib/coming-soon";
import { HOME_PATH, LANDING_PATH } from "@/lib/routes";
import { Logo } from "@/components/brand/logo";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import { HEADER_LINKS, SIGN_IN_LINK, SIGN_UP_LINK, type MarketingLink } from "./marketing-nav";

/**
 * The public site's header: a white pill floating over whatever section is behind it.
 *
 * Shared by every marketing page through `app/(marketing)/layout.tsx`, which is also the only thing
 * that knows whether there is a session — see `signedIn` below. Sticky, so a visitor who has read to
 * the bottom of the page does not have to scroll back to find Sign Up.
 *
 * `--marketing-header` (globals.css) sizes this bar and the hero's top padding together; it lives on
 * `:root` because the header and `<main>` are siblings.
 */
export function SiteHeader({ signedIn }: { signedIn: boolean }) {
  const pathname = usePathname();

  return (
    <header className="sticky top-0 z-50 h-(--marketing-header)">
      <div className="mx-auto flex h-full max-w-[96rem] items-center px-3 py-2.5 sm:px-6 lg:px-10 lg:py-4">
        <div className="flex h-full w-full items-center gap-3 rounded-full bg-background px-4 shadow-[0_10px_40px_-12px_color-mix(in_oklch,var(--brand),transparent_75%)] ring-1 ring-foreground/5 sm:px-5 lg:gap-8 lg:px-8">
          {/* The wordmark points at `/`, not at `HOME_PATH`: on the public site it means "the top of
              this site", even for a signed-in visitor, who has a Dashboard button beside it. */}
          <Link
            href={LANDING_PATH}
            aria-label="SkillOS — home"
            className="shrink-0 rounded-lg focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
          >
            <Logo priority className="w-32 sm:w-36" />
          </Link>

          <nav aria-label="Main" className="ml-auto hidden items-center gap-6 lg:flex 2xl:gap-8">
            {HEADER_LINKS.map((link) => (
              <NavLink key={link.label} link={link} active={isActivePath(pathname, link.href)} />
            ))}
          </nav>

          {/* `ml-auto lg:ml-8`: below `lg` the nav is hidden and this block must push right on its
              own; above it, a second auto margin would split the free space instead of packing. */}
          <div className="ml-auto flex shrink-0 items-center gap-2 lg:ml-8 lg:gap-3">
            <AuthActions signedIn={signedIn} />
            <MarketingDrawer signedIn={signedIn} pathname={pathname} />
          </div>
        </div>
      </div>
    </header>
  );
}

/* ------------------------------------------------------------------ nav row */

const NAV_LINK =
  "whitespace-nowrap rounded-md text-[0.9375rem] font-medium text-foreground transition-colors hover:text-brand focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:outline-none";

/** A header link, or the `<button>` that stands in for one until the page exists. See marketing-nav.ts. */
function NavLink({ link, active }: { link: MarketingLink; active: boolean }) {
  return link.ready ? (
    <Link
      href={link.href}
      aria-current={active ? "page" : undefined}
      className={cn(NAV_LINK, active && "text-brand")}
    >
      {link.label}
    </Link>
  ) : (
    <button type="button" onClick={() => comingSoon(link.label)} className={NAV_LINK}>
      {link.label}
    </button>
  );
}

/* ---------------------------------------------------------------- auth pair */

/**
 * Login + Sign Up for a visitor, or a single Go to Dashboard for somebody with a session —
 * replaced, not added alongside. `signedIn` is resolved on the server before any HTML is sent, so
 * the first paint is already the right pair.
 */
const PILL =
  "inline-flex h-10 items-center gap-1.5 rounded-full px-4 text-sm font-semibold transition-colors focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none lg:h-11 lg:px-6 lg:text-[0.9375rem]";

function AuthActions({ signedIn }: { signedIn: boolean }) {
  if (signedIn) {
    return (
      <Link href={HOME_PATH} className={cn(PILL, "bg-brand text-white hover:bg-brand/90")}>
        <LayoutDashboard className="size-4" />
        <span className="hidden sm:inline">Go to Dashboard</span>
        <span className="sm:hidden">Dashboard</span>
      </Link>
    );
  }

  return (
    <>
      <Link
        href={SIGN_IN_LINK.href}
        className={cn(PILL, "hidden text-brand ring-1 ring-brand/40 hover:bg-brand/5 ring-inset sm:inline-flex")}
      >
        {SIGN_IN_LINK.label}
        <ArrowUpRight className="size-4" />
      </Link>
      <Link
        href={SIGN_UP_LINK.href}
        className={cn(PILL, "hidden bg-brand text-white hover:bg-brand/90 sm:inline-flex")}
      >
        {SIGN_UP_LINK.label}
        <ArrowUpRight className="size-4" />
      </Link>
    </>
  );
}

/* -------------------------------------------------------------------- drawer */

/**
 * The header as a drawer below `lg`, carrying the nav links and, below `sm`, the auth pair.
 * `onNavigate` closes it after a row is chosen — a client-side route change does not unmount a dialog.
 */
function MarketingDrawer({ signedIn, pathname }: { signedIn: boolean; pathname: string }) {
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <button
        type="button"
        aria-label="Open navigation"
        onClick={() => setOpen(true)}
        className="grid size-10 place-items-center rounded-full text-foreground transition-colors hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none lg:hidden"
      >
        <Menu className="size-5" />
      </button>

      <SheetContent side="right" showCloseButton={false} className="w-[19rem] gap-0 overflow-y-auto p-0 sm:max-w-[19rem]">
        <SheetTitle className="sr-only">Navigation</SheetTitle>

        <div className="flex items-center justify-between border-b px-5 py-4">
          <Logo className="w-32" />
          <button
            type="button"
            aria-label="Close navigation"
            onClick={close}
            className="grid size-9 place-items-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
          >
            <X className="size-5" />
          </button>
        </div>

        <nav aria-label="Main" className="flex flex-col gap-1 p-3">
          {HEADER_LINKS.map((link) => (
            <DrawerRow key={link.label} link={link} active={isActivePath(pathname, link.href)} onNavigate={close} />
          ))}
        </nav>

        <div className="mt-auto flex flex-col gap-2.5 border-t p-4 sm:hidden">
          {signedIn ? (
            <Link href={HOME_PATH} onClick={close} className={cn(PILL, "w-full justify-center bg-brand text-white hover:bg-brand/90")}>
              <LayoutDashboard className="size-4" />
              Go to Dashboard
            </Link>
          ) : (
            <>
              <Link href={SIGN_UP_LINK.href} onClick={close} className={cn(PILL, "w-full justify-center bg-brand text-white hover:bg-brand/90")}>
                {SIGN_UP_LINK.label}
                <ArrowUpRight className="size-4" />
              </Link>
              <Link
                href={SIGN_IN_LINK.href}
                onClick={close}
                className={cn(PILL, "w-full justify-center text-brand ring-1 ring-brand/40 hover:bg-brand/5 ring-inset")}
              >
                {SIGN_IN_LINK.label}
                <ArrowUpRight className="size-4" />
              </Link>
            </>
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
}

const DRAWER_ROW =
  "flex w-full cursor-pointer items-center rounded-lg px-3 py-2.5 text-left text-[0.9375rem] font-medium text-foreground transition-colors hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:outline-none";

function DrawerRow({ link, active, onNavigate }: { link: MarketingLink; active: boolean; onNavigate: () => void }) {
  return link.ready ? (
    <Link
      href={link.href}
      onClick={onNavigate}
      aria-current={active ? "page" : undefined}
      className={cn(DRAWER_ROW, active && "bg-brand-tint text-brand-indigo")}
    >
      {link.label}
    </Link>
  ) : (
    <button
      type="button"
      className={DRAWER_ROW}
      onClick={() => {
        comingSoon(link.label);
        onNavigate();
      }}
    >
      {link.label}
    </button>
  );
}

/** Match a navigation section without letting `/foo` also match an unrelated `/foobar` route. */
function isActivePath(pathname: string, href: string) {
  return pathname === href || (href !== "/" && pathname.startsWith(`${href}/`));
}
