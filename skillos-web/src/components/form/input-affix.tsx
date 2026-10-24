import { cn } from "@/lib/utils";

/**
 * Puts an icon and/or a trailing control INSIDE an input's border.
 *
 * Named `InputAffix` rather than `InputGroup` because `components/ui/input-group.tsx` — shadcn's own,
 * pulled in as a dependency of the combobox — already owns that name and solves the problem the
 * other way round: it draws the border itself and hosts a borderless input, where this one overlays
 * affixes on top of a normal bordered `<Input>`. Two components called `InputGroup` with opposite
 * anatomies is a mis-import waiting to happen, and the auth screens are styled against this one.
 *
 * The padding that clears them is applied here, targeting `[data-slot=input]` — the attribute every
 * `<Input>` already carries — so callers can't render an icon and forget the `ps-*` that stops the
 * text running underneath it. That desync is the entire reason this component exists.
 *
 * The slot width is one variable, `--input-affix`, used for both the affix box and the input's
 * padding, so they cannot drift. Override it to suit the control's height — the 2.75rem default
 * suits the default 2rem-tall `<Input>`; a taller field wants a wider gutter:
 *
 *   <InputAffix className="[--input-affix:3.25rem]" leading={<Mail />}>…
 *
 * The trailing gutter has its own variable, `--input-affix-end`, defaulting to the same value. Two
 * variables because the two ends carry different things: leading is always a fixed-size icon, while
 * trailing may be a word — the register form puts "Verify" and then "Verified" there. Widening the
 * single variable to fit that text would push the icon at the other end just as far in, leaving it
 * marooned in the middle of the field:
 *
 *   <InputAffix className="[--input-affix-end:6rem]" leading={<Mail />} trailing={<VerifyButton />}>…
 *
 * Logical properties (`ps`/`pe`, `start`/`end`) rather than left/right, because components.json has
 * `"rtl": false` today but the API's users carry a `languageCode` and Hindi resources already ship
 * (`ErrorMessages.hi.resx`) — a future RTL locale shouldn't need this file reopened.
 */

interface Props extends React.ComponentProps<"div"> {
  /** Usually a lucide icon. Never interactive — it's `pointer-events-none` so clicks reach the input. */
  leading?: React.ReactNode;
  /** A reveal toggle, a clear button. Interactive, so it keeps its pointer events. */
  trailing?: React.ReactNode;
}

export function InputAffix({ className, leading, trailing, children, ...props }: Props) {
  return (
    <div
      data-slot="input-affix"
      className={cn(
        "relative flex w-full items-center [--input-affix:2.75rem] [--input-affix-end:var(--input-affix)]",
        leading && "[&>[data-slot=input]]:ps-(--input-affix)",
        trailing && "[&>[data-slot=input]]:pe-(--input-affix-end)",
        className,
      )}
      {...props}
    >
      {leading && (
        <span className="pointer-events-none absolute inset-y-0 start-0 flex w-(--input-affix) items-center justify-center text-muted-foreground [&_svg:not([class*='size-'])]:size-[1.125rem]">
          {leading}
        </span>
      )}
      {children}
      {trailing && (
        <span className="absolute inset-y-0 end-0 flex w-(--input-affix-end) items-center justify-center">
          {trailing}
        </span>
      )}
    </div>
  );
}
