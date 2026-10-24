import { cn } from "@/lib/utils";

/**
 * The wrapper every skeleton in the app sits in.
 *
 * It exists for one reason: a skeleton is a screenful of empty `<div>`s, and an empty div announces
 * nothing. Someone using a screen reader would hear the page go from the previous screen to silence
 * and then, some time later, to the real content — with no indication that anything is on its way.
 * `role="status"` with a label is what turns that silence into "Loading your dashboard".
 *
 * `role="status"` is a polite live region, so it never interrupts what the reader is already saying,
 * and `aria-busy` tells assistive tech the subtree is mid-update. The label lives on the wrapper
 * rather than in an `sr-only` child so there is exactly one string to keep honest per screen.
 *
 * The blocks inside need no `aria-hidden` — they hold no text and expose no role, so there is
 * nothing for them to announce beyond the label above.
 *
 * `className` takes the layout classes of whatever the skeleton is standing in for, so this wrapper
 * replaces that screen's outermost element rather than adding a box around it. Adding one would
 * change the very grid the skeleton is trying to imitate.
 */
interface Props {
  /** Read aloud while the screen loads. A sentence, not a word — "Loading your dashboard". */
  label: string;
  className?: string;
  children: React.ReactNode;
}

export function SkeletonScreen({ label, className, children }: Props) {
  return (
    <div role="status" aria-busy="true" aria-label={label} className={cn(className)}>
      {children}
    </div>
  );
}
