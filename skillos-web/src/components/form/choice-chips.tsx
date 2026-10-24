"use client";

import { Radio } from "@base-ui/react/radio";
import { RadioGroup } from "@base-ui/react/radio-group";
import { cn } from "@/lib/utils";

/**
 * A row of pills where exactly one is chosen — a level, a band, a source.
 *
 * ## Why a radio group and not a row of buttons
 *
 * The options are mutually exclusive and exactly one is picked, which is what a radio group IS.
 * Buttons look identical and cost three things no screenshot shows: a screen reader announces N
 * unrelated controls rather than "1 of N" in a named group, Tab lands on every chip instead of
 * entering the group once, and the arrow keys do nothing.
 *
 * ## Base UI owns the keyboard, not this file
 *
 * `RadioGroup` implements the WAI-ARIA pattern — roving tabindex, arrow keys that move *and* select,
 * Home/End, and a hidden input per option so the group can be submitted in a form. That was forty
 * lines of hand-written `onKeyDown` and a `useRef` array here before; the primitive does it, and
 * does the parts the hand-rolled version skipped (RTL-aware arrows, form integration). There is no
 * shadcn chip variant to start from — `ui/radio-group.tsx` draws circular radio dots — so this
 * styles the primitive directly rather than fighting a component built for a different shape.
 *
 * `aria-labelledby` points at the field's own heading rather than repeating it here, so the group's
 * accessible name and the visible label are literally the same text and cannot drift.
 */

export interface ChoiceChipOption {
  value: string;
  label: string;
}

interface Props {
  options: readonly ChoiceChipOption[];
  value: string | null;
  onChange: (value: string) => void;
  /** Id of the element labelling this group — the field heading beside it. */
  labelledBy?: string;
  /** Submits the chosen value under this name when the group is inside a `<form>`. */
  name?: string;
  /**
   * Announces the group as required. `aria-required`, not the `required` attribute: these forms are
   * submitted by a button handler rather than a native submit, so the browser's own blocking never
   * runs and the attribute would promise an enforcement that isn't there.
   */
  required?: boolean;
  disabled?: boolean;
  className?: string;
  optionClassName?: string;
}

export function ChoiceChips({
  options,
  value,
  onChange,
  labelledBy,
  name,
  required,
  disabled,
  className,
  optionClassName,
}: Props) {
  return (
    <RadioGroup
      // `?? ""`, not `?? undefined`. Base UI decides controlled-or-not from the FIRST render and
      // reads `undefined` as uncontrolled, so an unanswered group would flip to controlled the
      // moment something is picked — the React warning about exactly that. The empty string is
      // defined, so the group is controlled throughout, and it matches no option, so nothing is
      // checked until one is.
      value={value ?? ""}
      onValueChange={(next) => onChange(next as string)}
      aria-labelledby={labelledBy}
      aria-required={required || undefined}
      name={name}
      disabled={disabled}
      className={cn("flex flex-wrap gap-2.5", className)}
    >
      {options.map((option) => (
        <Radio.Root
          key={option.value}
          value={option.value}
          className={cn(
            "cursor-pointer rounded-full px-5 py-2.5 text-sm font-medium transition-all outline-none",
            "focus-visible:ring-3 focus-visible:ring-ring/50",
            "data-disabled:cursor-not-allowed data-disabled:opacity-60",
            // The design's selected state is one green for every chip rather than a per-option
            // accent, so "chosen" reads the same wherever your eye lands.
            "data-checked:bg-[#5BB27E] data-checked:text-white data-checked:shadow-[0_6px_14px_-8px_rgba(91,178,126,0.9)]",
            "data-unchecked:border data-unchecked:border-border data-unchecked:bg-card data-unchecked:text-foreground",
            "data-unchecked:hover:border-[#5BB27E]/50 data-unchecked:hover:bg-[#5BB27E]/5",
            optionClassName,
          )}
        >
          {option.label}
        </Radio.Root>
      ))}
    </RadioGroup>
  );
}
