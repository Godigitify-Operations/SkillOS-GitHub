"use client";

import { useEffect, useRef, useSyncExternalStore } from "react";
import { Search } from "lucide-react";
import { SidebarTrigger } from "@/components/ui/sidebar";
import { cn } from "@/lib/utils";
import { comingSoon } from "@/lib/coming-soon";

/**
 * The pieces the topbar is built from: the sticky shell, the search field and the round icon
 * controls. Kept apart from `topbar.tsx` so the geometry is separate from which controls are shown.
 *
 * **`TopbarShell`'s padding repeats the `<main>` wrapper in `app/(portal)/layout.tsx` on purpose.**
 * The two have to agree or the avatar stops lining up with the right edge of the cards below it. If
 * you change one, change both.
 */

/* ------------------------------------------------------------------- shell */

export function TopbarShell({ children }: { children: React.ReactNode }) {
  return (
    <header className="sticky top-0 z-30 bg-portal-canvas">
      <SidebarTrigger className="hidden lg:inline-flex absolute left-3 top-1/2 z-50 -translate-y-1/2 size-9 cursor-pointer pointer-events-auto rounded-lg border border-slate-200/80 bg-white text-slate-600 shadow-2xs hover:bg-slate-100 hover:text-slate-900" />
      <div className="w-full px-3 sm:px-4 md:px-6 lg:pl-14 lg:pr-8">
        <div className="mx-auto flex h-[64px] w-full max-w-[1320px] items-center justify-between gap-2.5 sm:h-[72px] sm:gap-4 lg:h-[84px] lg:gap-8">
          {children}
        </div>
      </div>
    </header>
  );
}

/* ------------------------------------------------------------------ search */

/**
 * The search field matching Figma node #338:5858 (705x50, #EEF1F8, 12px radius).
 */
const noopSubscribe = () => () => { };

const readModifier = () => (/mac|iphone|ipad|ipod/i.test(navigator.userAgent) ? "⌘" : "Ctrl");

const serverModifier = () => null;

interface SearchProps {
  placeholder?: string;
  ariaLabel?: string;
  what?: string;
}

export function TopbarSearch({ placeholder = "Search", ariaLabel = "Search", what = "Search" }: SearchProps) {
  const input = useRef<HTMLInputElement>(null);
  const modifier = useSyncExternalStore(noopSubscribe, readModifier, serverModifier);

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.key.toLowerCase() !== "k" || !(event.metaKey || event.ctrlKey)) return;
      event.preventDefault();
      input.current?.focus();
    }

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  return (
    <form
      role="search"
      className="relative min-w-0 flex-1 max-w-[620px]"
      onSubmit={(event) => {
        event.preventDefault();
        comingSoon(what);
      }}
    >
      <div
        className="pointer-events-none absolute left-1.5 top-1/2 flex size-7 sm:size-8 -translate-y-1/2 items-center justify-center rounded-full bg-portal-theme-blue text-white shadow-xs"
        aria-hidden="true"
      >
        <Search className="size-3.5 sm:size-4 text-white" strokeWidth={2.2} />
      </div>
      <input
        ref={input}
        type="search"
        name="q"
        aria-label={ariaLabel}
        placeholder={placeholder}
        className="h-10 sm:h-11 w-full rounded-full bg-portal-search-bg border border-slate-300 pr-3 sm:pr-4 lg:pr-14 pl-10 sm:pl-12 text-xs lg:text-sm font-semibold text-slate-900 outline-none placeholder:text-slate-400 focus:border-portal-theme-blue focus:bg-white focus:ring-2 focus:ring-portal-theme-blue/20 transition-all font-sans"
      />

      {modifier && (
        <kbd
          aria-hidden="true"
          className="pointer-events-none absolute top-1/2 right-3.5 hidden -translate-y-1/2 rounded-md bg-white/80 border border-black/5 px-2 py-1 font-sans text-[0.6875rem] font-medium text-slate-400 lg:block shadow-2xs"
        >
          {modifier} K
        </kbd>
      )}
    </form>
  );
}

/* ---------------------------------------------------------------- controls */

/**
 * Notification icon button matching Figma node #338:5865 (48x48, #F5F7F9, 12px radius, red dot).
 */
export function TopbarIconButton({
  label,
  icon: Icon,
  unread = 1,
  onClick,
  className,
}: {
  label: string;
  icon: React.ComponentType<{ className?: string; strokeWidth?: number }>;
  unread?: number;
  onClick: () => void;
  className?: string;
}) {
  return (
    <button
      type="button"
      aria-label={unread > 0 ? `${label}, ${unread} unread` : label}
      onClick={onClick}
      className={cn(
        "relative flex size-10 sm:size-12 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-700 transition-colors hover:bg-slate-200/70 focus-visible:ring-2 focus-visible:ring-portal-theme-blue/40 focus-visible:outline-none cursor-pointer",
        className
      )}
    >
      <Icon className="size-4.5 sm:size-5 text-slate-700" strokeWidth={1.75} />
      {unread > 0 && (
        <span
          aria-hidden="true"
          className="absolute top-2.5 right-2.5 sm:top-3.5 sm:right-3.5 size-2 rounded-full bg-red-500 ring-2 ring-slate-100"
        />
      )}
    </button>
  );
}
