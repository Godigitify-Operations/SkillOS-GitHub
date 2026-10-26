import { comingSoon as notYet } from "@/lib/coming-soon";

/**
 * Control sizing and vertical rhythm for the auth screens, measured off the mockups. Bigger than the
 * app's default 32px `<Input>`, which is tuned for dense admin tables.
 *
 * Every vertical value resolves against `--auth-control` / `--auth-u`, published by the `.auth-fit`
 * class (globals.css) — so these classes only work inside an `.auth-fit` element, which
 * `<AuthShell>` applies. Each `var()` carries the design value as its fallback: without one, an
 * undefined variable invalidates the whole `calc()`, the declaration is dropped, and the gap
 * silently becomes zero — which reads as a broken layout rather than a missing class.
 */
export const CONTROL = {
  /** Widens InputAffix's icon gutter to suit a 54px-tall field. */
  affix: "[--input-affix:3.25rem]",
  /** `border-transparent` because the design outlines with fill, not a stroke. */
  field:
    "h-[var(--auth-control,3.375rem)] rounded-2xl border-transparent bg-surface-subtle text-base md:text-base dark:bg-surface-subtle",
  /** Same height and radius as a field, so button and fields form one column. */
  button: "h-[var(--auth-control,3.375rem)] w-full rounded-2xl text-base",
  /** Label to control. `<Field>` defaults to 8px, too tight for controls this size. */
  field_gap: "gap-[calc(var(--auth-u,1rem)*0.85)]",
  /** Between fields, and between the last field and the submit button. */
  form_gap: "gap-[calc(var(--auth-u,1rem)*1.9)]",
  /** Widest gap on the screen: form, federated block, footer line. */
  block_gap: "gap-[calc(var(--auth-u,1rem)*2.6)]",
} as const;

export const DIAL_CODE = "+91";

/**
 * Wording for `lib/coming-soon` on the signed-out screens: Google sign-in and password reset. Both
 * need someone else to act, which the generic message can't say — inside the app the answer is
 * usually "wait for the screen".
 *
 * Delete a call to this the moment its endpoint lands.
 */
export function comingSoon(what: string): void {
  notYet(what, "Ask an administrator to help you in the meantime.");
}
