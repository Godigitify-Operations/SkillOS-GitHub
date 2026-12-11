import { Check, Circle, X } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * A password strength meter, criteria checklist, and matching indicator.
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
 * The policy rules: upper, lower, digit, symbol, 8+ characters.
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
    // Keep this set aligned with RegisterLearnerValidator, ResetPasswordValidator, and ChangePasswordValidator.
    test: (value) => /[^A-Za-z0-9]/.test(value),
  },
];

export function passwordIssue(value: string): string | undefined {
  return PASSWORD_RULES.find((rule) => !rule.test(value))?.message;
}

/**
 * The four bands, indexed by how many rules are met.
 */
const BANDS = [
  null,
  { label: "Weak", bar: "bg-red-500", text: "text-red-500" },
  { label: "Weak", bar: "bg-red-500", text: "text-red-500" },
  { label: "Fair", bar: "bg-amber-500", text: "text-amber-500" },
  { label: "Good", bar: "bg-blue-500", text: "text-blue-500" },
  { label: "Strong", bar: "bg-emerald-600", text: "text-emerald-600" },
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

              return (
                <li
                  key={rule.id}
                  className={cn(
                    "flex items-center gap-1.5 text-[11px] sm:text-xs transition-colors",
                    passed ? "text-emerald-600 font-medium" : "text-slate-400",
                  )}
                >
                  {passed ? (
                    <Check className="size-3.5 stroke-[2.5] text-emerald-600 shrink-0" />
                  ) : (
                    <Circle className="size-1.5 fill-slate-300 text-transparent shrink-0" />
                  )}
                  <span>{rule.label}</span>
                  <span className="sr-only">{passed ? " — done" : " — still needed"}</span>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    );
  }

  export interface PasswordMatchIndicatorProps {
    password?: string;
    confirmPassword?: string;
    className?: string;
  }

  /**
   * PasswordMatchIndicator:
   * Displays instant feedback under Confirm Password field:
   * - "Passwords match" in green with checkmark
   * - "Passwords do not match" in red with X icon
   */
  export function PasswordMatchIndicator({
    password = "",
    confirmPassword = "",
    className,
  }: PasswordMatchIndicatorProps) {
    if (!confirmPassword) return null;

    const isMatch = Boolean(password && confirmPassword === password);

    return (
      <div
        role="status"
        aria-live="polite"
        className={cn(
          "flex items-center gap-1.5 text-xs font-medium transition-colors pt-1",
          isMatch ? "text-emerald-600" : "text-red-500",
          className,
        )}
      >
        {isMatch ? (
          <>
            <Check className="size-3.5 stroke-[2.5] text-emerald-600 shrink-0" />
            <span>Passwords match</span>
          </>
        ) : (
          <>
            <X className="size-3.5 stroke-[2.5] text-red-500 shrink-0" />
            <span>Passwords do not match</span>
          </>
        )}
      </div>
    );
  }
