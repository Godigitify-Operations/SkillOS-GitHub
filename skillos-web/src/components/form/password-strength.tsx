import { Check, Circle } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * A password strength meter and the checklist that explains it.
 *
 * This lives in `components/form/` rather than `components/ui/` for the reason spelled out in
 * field.tsx: `ui/` is the shadcn CLI's territory. There is no password-strength item in the shadcn
 * registry to generate — and no third-party registry configured in components.json — so this is
 * hand-written on the app's own tokens, and kept where `shadcn add` will never overwrite it.
 *
 * ## It scores the policy, not entropy
 *
 * The score is simply how many of `PASSWORD_RULES` the value satisfies. That is deliberately cruder
 * than a real estimator (zxcvbn and friends), and the trade is made on purpose: an entropy score
 * disagrees with the checklist printed directly beneath it — "correct horse battery staple" is
 * genuinely strong and fails four of these rules — and a meter that contradicts the list of things
 * you are being told to fix is worse than a coarse one. It also keeps a ~400KB dictionary out of a
 * bundle on the app's most SEO-sensitive route.
 *
 * Because the rules ARE the score, the form's validation schema must be built from this same array
 * rather than repeating the regexes. `passwordIssue` exists for exactly that.
 */

export interface PasswordRule {
  id: string;
  /** Checklist wording — a noun phrase, kept short enough to sit two or three to a row. */
  label: string;
  /** Validation wording — an instruction, shown by the field's error line. */
  message: string;
  test: (value: string) => boolean;
}

/**
 * The policy, in one place.
 *
 * It mirrors the seeded admin credential's shape (upper, lower, digit, symbol, 8+), which is the
 * closest thing to a stated policy the backend has. Order matters twice over: it is the order of the
 * checklist, and the first unmet rule is the message a caller shows.
 */
export const PASSWORD_RULES: readonly PasswordRule[] = [
  {
    id: "length",
    label: "8+ characters",
    message: "Use at least 8 characters",
    test: (value) => value.length >= 8,
  },
  {
    id: "lowercase",
    label: "Lowercase letter",
    message: "Include a lowercase letter",
    test: (value) => /[a-z]/.test(value),
  },
  {
    id: "uppercase",
    label: "Uppercase letter",
    message: "Include an uppercase letter",
    test: (value) => /[A-Z]/.test(value),
  },
  {
    id: "digit",
    label: "Number",
    message: "Include a number",
    test: (value) => /\d/.test(value),
  },
  {
    id: "symbol",
    label: "Symbol",
    message: "Include a symbol",
    test: (value) => /[^A-Za-z0-9]/.test(value),
  },
];

/**
 * The message for the first rule a value fails, or undefined when it passes all of them.
 *
 * Built for a validation schema: `superRefine`ing with this keeps the form's rules and the meter's
 * rules the same rules, so the checklist can never say "done" while the field says otherwise.
 */
export function passwordIssue(value: string): string | undefined {
  return PASSWORD_RULES.find((rule) => !rule.test(value))?.message;
}

/**
 * The four bands, indexed by how many rules are met.
 *
 * Index 0 is unused at render time (an empty meter is not drawn at all), and one and two rules both
 * land on "Weak" — five rules over four bands has to double up somewhere, and the least useful
 * distinction to draw is between two flavours of far-too-weak.
 */
const BANDS = [
  null,
  { label: "Weak", bar: "bg-destructive", text: "text-destructive" },
  { label: "Weak", bar: "bg-destructive", text: "text-destructive" },
  { label: "Fair", bar: "bg-brand-accent", text: "text-brand-accent" },
  { label: "Good", bar: "bg-sage", text: "text-sage" },
  { label: "Strong", bar: "bg-success", text: "text-success" },
] as const;

const SEGMENTS = 4;

interface Props {
  /** The password as typed. An empty string renders nothing. */
  value: string;
  className?: string;
}

export function PasswordStrength({ value, className }: Props) {
  // An empty field is not "weak", it is unanswered — and a red bar under a field nobody has typed
  // in yet reads as a mistake the user has already made.
  if (!value) return null;

  const met = PASSWORD_RULES.filter((rule) => rule.test(value)).length;
  const band = BANDS[met] ?? BANDS[1];
  // How many rules map onto how many segments: 5 rules, 4 bars, so the two "Weak" scores share one.
  const filled = Math.min(SEGMENTS, Math.max(1, met - 1));
  const isStrong = met === PASSWORD_RULES.length;

  return (
    <div className={cn("flex flex-col gap-2", className)}>
      <div className="flex items-center gap-3">
        {/*
          role="progressbar" with the aria value attributes, as in shared/step-progress.tsx — it is
          what makes the bar mean anything without sight of the colour. It is NOT a live region, and
          shouldn't be: a strength that re-announced itself on every keystroke would talk over the
          characters being typed.
        */}
        <div
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={SEGMENTS}
          aria-valuenow={filled}
          aria-valuetext={`Password strength: ${band.label}`}
          className="flex flex-1 gap-1.5"
        >
          {Array.from({ length: SEGMENTS }, (_, index) => (
            <span
              key={index}
              className={cn(
                "h-1 flex-1 rounded-full transition-colors duration-300",
                index < filled ? band.bar : "bg-foreground/10",
              )}
            />
          ))}
        </div>

        {/* aria-hidden: the bar above already announces these exact words as its value text. */}
        <p aria-hidden="true" className={cn("text-xs font-semibold", band.text)}>
          {band.label}
        </p>
      </div>

      {/*
        The checklist retires once there is nothing left on it. Five permanent lines under a field on
        a form this long is a lot of screen for advice that has stopped applying — and its
        disappearance is itself the confirmation, alongside the bar going full and green.
      */}
      {!isStrong && (
        <ul className="flex flex-wrap gap-x-3 gap-y-1">
          {PASSWORD_RULES.map((rule) => {
            const passed = rule.test(value);
            const Icon = passed ? Check : Circle;

            return (
              <li
                key={rule.id}
                className={cn(
                  "flex items-center gap-1 text-xs transition-colors",
                  passed ? "text-success" : "text-muted-foreground",
                )}
              >
                {/* Fading the unmet marker, rather than colouring it, keeps "not yet" from
                    reading as "wrong" while the field is still being typed into. */}
                <Icon aria-hidden="true" className={cn("size-3 shrink-0", !passed && "opacity-60")} />
                {rule.label}
                {/* The icon is the only visual state, and it is decorative — so say it in words. */}
                <span className="sr-only">{passed ? " — done" : " — still needed"}</span>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
