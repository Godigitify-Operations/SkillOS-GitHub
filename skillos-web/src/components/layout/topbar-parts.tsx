"use client";

import { useEffect, useRef, useSyncExternalStore } from "react";
import { Search } from "lucide-react";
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
    <header className="sticky top-0 z-30 bg-canvas/90 backdrop-blur-sm">
      <div className="flex h-16 w-full items-center gap-3 px-4 md:px-6 lg:h-[5.25rem] lg:gap-6 lg:px-10">
        {children}
      </div>
    </header>
  );
}

/* ------------------------------------------------------------------ search */

/**
 * The search field, and the keyboard shortcut its chip advertises.
 *
 * **The chip is only drawn once we know which key to name.** `⌘K` on a Windows machine is a
 * shortcut that does not exist, and `Ctrl K` on a Mac is the wrong one — but the platform is only
 * knowable in the browser, and rendering a guess on the server would make the first client render
 * disagree with the HTML. `useSyncExternalStore` is the sanctioned way to say that: an explicit
 * server snapshot (`null`, draw nothing) and a client snapshot (the real key). The chip therefore
 * appears a frame late rather than being briefly wrong, and without an effect that sets state on
 * mount — which is a cascading render React now warns about.
 *
 * The shortcut itself is real: the listener focuses the field. A chip promising a key that does
 * nothing is worse than no chip, and it costs eight lines to keep the promise.
 *
 * `preventDefault` matters — Ctrl/⌘+K is Firefox's own "focus the search bar" and, in some IDE
 * browsers, a link shortcut. Without it the browser wins and the page appears to ignore the key.
 *
 * Only one of these may be mounted at a time, which is true today — each shell renders one. Two
 * would both grab the same key and the second listener would win silently.
 */

/** Never fires: the platform cannot change while the page is open. */
const noopSubscribe = () => () => {};

const readModifier = () => (/mac|iphone|ipad|ipod/i.test(navigator.userAgent) ? "⌘" : "Ctrl");

const serverModifier = () => null;

interface SearchProps {
  placeholder: string;
  /** The field's accessible name. The placeholder is not one — it disappears on the first keystroke. */
  ariaLabel: string;
  /** What the not-yet-built toast should call this search. */
  what?: string;
}

export function TopbarSearch({ placeholder, ariaLabel, what = "Search" }: SearchProps) {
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
      className="relative min-w-0 flex-1 lg:max-w-[46rem]"
      onSubmit={(event) => {
        event.preventDefault();
        comingSoon(what);
      }}
    >
      <Search
        className="pointer-events-none absolute top-1/2 left-4 size-4 -translate-y-1/2 text-muted-foreground"
        aria-hidden="true"
      />
      <input
        ref={input}
        type="search"
        name="q"
        aria-label={ariaLabel}
        placeholder={placeholder}
        className="h-11 w-full rounded-xl bg-card pr-4 pl-11 text-sm text-foreground ring-1 ring-border/70 outline-none placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring/50 lg:h-[3.25rem] lg:pr-16"
      />

      {/*
        `aria-hidden`, and hidden under `lg` where the key does not exist to press. A screen reader
        gains nothing from "command K" appended to the field's label, and a touch device gains less.
      */}
      {modifier && (
        <kbd
          aria-hidden="true"
          className="pointer-events-none absolute top-1/2 right-3 hidden -translate-y-1/2 rounded-md bg-muted px-2 py-1 font-sans text-[0.6875rem] font-medium text-muted-foreground lg:block"
        >
          {modifier} K
        </kbd>
      )}
    </form>
  );
}

/* ---------------------------------------------------------------- controls */

export const TOPBAR_CONTROL =
  "relative grid size-10 place-items-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:outline-none lg:size-11";

/**
 * A round icon control with an optional unread count over it.
 *
 * `label` is the accessible name and already includes the count — "Notifications, 3 unread" — which
 * is why the badge itself is `aria-hidden`. Leaving it exposed makes a screen reader read
 * "Notifications 3 unread. 3."
 */
export function TopbarIconButton({
  label,
  icon: Icon,
  unread = 0,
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
      className={cn(TOPBAR_CONTROL, className)}
    >
      <Icon className="size-6" strokeWidth={1.75} />
      {/*
        The guard is `unread > 0` rather than `unread &&`: React renders the number `0` as a literal
        **0** on the page, so the falsy shorthand would draw a badge announcing nothing — the exact
        case the badge exists to rule out. Anything past 9 becomes "9+", because a three-digit number
        in a 16px disc is a smudge.
      */}
      {unread > 0 && (
        <span
          aria-hidden="true"
          className="absolute top-0.5 right-0.5 grid min-w-4 place-items-center rounded-full bg-red-500 px-1 text-[0.625rem] leading-4 font-bold text-white lg:top-1 lg:right-1"
        >
          {unread > 9 ? "9+" : unread}
        </span>
      )}
    </button>
  );
}
