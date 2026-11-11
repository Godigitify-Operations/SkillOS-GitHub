import { Check, Circle } from "lucide-react";
import { cn } from "@/lib/utils";

export interface PhoneRule {
  id: string;
  label: string;
  test: (value: string) => boolean;
}

export const PHONE_RULES: readonly PhoneRule[] = [
  {
    id: "length",
    label: "7–15 digits",
    test: (value) => {
      const digits = (value.match(/\d/g) || []).length;
      return digits >= 7 && digits <= 15;
    },
  },
  {
    id: "country-code",
    label: "Country code (e.g. +1, +91)",
    test: (value) => /^\+?[1-9]/.test(value.trim()),
  },
  {
    id: "characters",
    label: "Numbers & symbols only (+, -, ())",
    test: (value) => {
      const trimmed = value.trim();
      return trimmed.length > 0 && !/[^\d\s\-().+]/.test(trimmed);
    },
  },
];

interface Props {
  value: string;
  className?: string;
}

export function PhoneValidation({ value, className }: Props) {
  if (!value) return null;

  return (
    <ul className={cn("flex flex-wrap gap-x-3 gap-y-1 pt-1", className)}>
      {PHONE_RULES.map((rule) => {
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
  );
}
