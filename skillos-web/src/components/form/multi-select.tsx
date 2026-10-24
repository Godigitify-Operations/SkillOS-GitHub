"use client";

import {
  Combobox,
  ComboboxChip,
  ComboboxChips,
  ComboboxChipsInput,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxItem,
  ComboboxList,
  ComboboxValue,
  useComboboxAnchor,
} from "@/components/ui/combobox";
import { LISTBOX_EMPTY, LISTBOX_LIST, LISTBOX_OPTION, LISTBOX_POPUP } from "./listbox";
import { cn } from "@/lib/utils";

/**
 * Type to filter, pick from a list, keep the picks as chips — with an optional cap.
 *
 * The generic "pick up to N" control, and the shape any
 * multi-value field in this app should take: skills, roles, tags, cohorts. Options are
 * `{ value, label }` and the component talks in `string[]` of `value`s, so a field can be posted
 * straight to the API without a translation table.
 *
 * ## This is shadcn's combobox, not a hand-rolled one
 *
 * The first version of this was ~200 lines: `role="combobox"` wired by hand to `aria-expanded`,
 * `aria-controls` and `aria-activedescendant`, a pointerdown-not-click outside handler, wrapping
 * arrow-key highlight, and a live region announcing the match count. All of that is correct and all
 * of it is what `components/ui/combobox.tsx` (Base UI, via `shadcn add combobox`) already does —
 * including the parts that version got wrong for free, like keeping the popup inside the viewport
 * and restoring focus on close. What is left here is the policy the primitive has no opinion on:
 * the cap, the chip styling and the counter.
 *
 * ## The dressing is the app's, not the primitive's
 *
 * Shadcn's defaults are a different design system's — 8px corners under this app's 12px fields, tight
 * rows, and a neutral grey highlight. The closed control is matched to `LocationInput`'s box, which is
 * the field directly below it on a form: same height, same radius, same border, and 16px of inset
 * to the text (8 on the chips box, 8 on the input inside it) so the placeholder starts on the same
 * vertical line. The open popup comes from `./listbox.ts`, which the location field also uses.
 *
 * ## The cap is enforced twice, deliberately
 *
 * Options past the limit are `disabled` so they cannot be reached by pointer or keyboard, AND
 * `onValueChange` drops any change that would exceed it. The first is the affordance; the second is
 * the guarantee — a controlled `value` handed in from outside can already be over the cap, and only
 * the guard stops the next keystroke making it worse. Removals are never blocked, or a field that
 * arrived full could never be emptied.
 */

export interface MultiSelectOption {
  value: string;
  label: string;
}

interface Props {
  options: readonly MultiSelectOption[];
  /** The selected `value`s, in the order they were picked. */
  value: string[];
  onChange: (value: string[]) => void;
  /** Maximum selections. Omit for unlimited; when set, the "n/max selected" counter appears. */
  max?: number;
  placeholder?: string;
  /** Appended to the counter once `max` is reached — how to change the answer, not just that it's full. */
  fullHint?: string;
  emptyMessage?: string;
  /** Id of the visible heading labelling this field, so the group's name can't drift from it. */
  labelledBy?: string;
  id?: string;
  disabled?: boolean;
  className?: string;
}

export function MultiSelect({
  options,
  value,
  onChange,
  max,
  placeholder = "Start typing to search",
  fullHint,
  emptyMessage = "No matches.",
  labelledBy,
  id,
  disabled,
  className,
}: Props) {
  // The popup measures itself against the chips box rather than the input inside it, so it opens
  // full width under the whole control instead of under the caret.
  const anchor = useComboboxAnchor();

  const isFull = max !== undefined && value.length >= max;

  // Base UI holds the option objects, not the slugs. Mapping through `options` rather than building
  // fresh objects keeps the references identical to the ones in `items`, which is what lets its
  // default `Object.is` selection check work — `isItemEqualToValue` below is the belt to that
  // braces, for the day these options come from a query that re-creates them on every fetch.
  const selected = value
    .map((slug) => options.find((option) => option.value === slug))
    .filter((option): option is MultiSelectOption => option !== undefined);

  return (
    <div className={cn("flex flex-col gap-2", className)}>
      <Combobox
        items={options}
        value={selected}
        multiple
        disabled={disabled}
        isItemEqualToValue={(a: MultiSelectOption, b: MultiSelectOption) => a.value === b.value}
        // Highlighting the first match means Enter picks the obvious thing, which is how a token
        // field is actually used — type three letters, Enter, type three more.
        autoHighlight
        onValueChange={(next: MultiSelectOption[]) => {
          if (max !== undefined && next.length > max && next.length > value.length) return;
          onChange(next.map((option) => option.value));
        }}
      >
        <ComboboxChips
          ref={anchor}
          aria-labelledby={labelledBy}
          // `p-2` twice: the second copy carries the primitive's own `has-chip` variant, which drops
          // the padding to 4px the moment a chip lands and would shrink the box under its first
          // answer. `dark:bg-card` for the same reason — the default fills it `input/30`, a shade
          // this app's cards use nowhere.
          className={cn(
            "min-h-12 gap-1.5 rounded-xl border border-border bg-card transition-colors",
            "p-2 has-data-[slot=combobox-chip]:p-2 dark:bg-card",
            "focus-within:border-ring focus-within:ring-3 focus-within:ring-ring/50",
          )}
        >
          <ComboboxValue>
            {(values: MultiSelectOption[]) => (
              <>
                {values.map((option) => (
                  <ComboboxChip
                    key={option.value}
                    aria-label={option.label}
                    // `text-sm`, not the primitive's `text-xs`: every other control on this card is
                    // 14px, and an answer set in 12px reads as a caption about the answer.
                    className="h-8 rounded-full bg-brand-tint px-3 text-sm font-medium text-primary"
                  >
                    {option.label}
                  </ComboboxChip>
                ))}
                <ComboboxChipsInput
                  id={id}
                  aria-labelledby={labelledBy}
                  disabled={isFull || disabled}
                  // Only while the field is empty. Once there are chips they say what is in here
                  // better than any placeholder, and a hint sitting on the same line as the last
                  // chip reads as a sixth chip.
                  placeholder={values.length > 0 ? "" : placeholder}
                  className="h-8 px-2 text-sm placeholder:text-muted-foreground"
                />
              </>
            )}
          </ComboboxValue>
        </ComboboxChips>

        <ComboboxContent anchor={anchor} className={LISTBOX_POPUP}>
          <ComboboxEmpty className={LISTBOX_EMPTY}>{emptyMessage}</ComboboxEmpty>
          <ComboboxList className={LISTBOX_LIST}>
            {(option: MultiSelectOption) => (
              <ComboboxItem
                key={option.value}
                value={option}
                // Not hidden once the cap is hit: a disabled row still shows what the answer could
                // have been, where a vanishing list looks like the search broke.
                disabled={isFull && !value.includes(option.value)}
                // `pr-9` on top of the shared row: this is the one listbox in the app that draws a
                // tick, and the tick is absolutely positioned — the shared `px-3` alone lets a long
                // subject name run underneath it.
                className={cn(LISTBOX_OPTION, "pr-9")}
              >
                {option.label}
              </ComboboxItem>
            )}
          </ComboboxList>
        </ComboboxContent>
      </Combobox>

      {max !== undefined && (
        <p className="text-xs text-muted-foreground">
          {value.length}/{max} selected
          {/*
            The way out of a full field, on the line that already reports fullness. It was the
            input's placeholder before, which put it inside the box beside the last chip — where it
            looked like another chip, and disappeared the moment you focused the field to fix it.
          */}
          {isFull && ` · ${fullHint ?? "remove one to change it"}`}
        </p>
      )}
    </div>
  );
}
