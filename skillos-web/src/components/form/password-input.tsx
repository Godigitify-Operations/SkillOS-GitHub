"use client";

import { useState } from "react";
import { Eye, EyeOff } from "lucide-react";
import { Input } from "@/components/ui/input";
import { InputAffix } from "./input-affix";
import { cn } from "@/lib/utils";

interface Props extends Omit<React.ComponentProps<"input">, "type"> {
  /** Icon shown inside the field's leading edge. */
  leading?: React.ReactNode;
  /** Class applied to the `<input>` itself, not the wrapper. */
  className?: string;
  /** Class applied to the wrapper. */
  groupClassName?: string;
}

/**
 * A password field with a reveal toggle.
 *
 * `type` is omitted from the props on purpose — this component owns it, and letting a caller pass
 * `type="password"` would leave the toggle silently inert.
 */
export function PasswordInput({ leading, className, groupClassName, ...props }: Props) {
  const [revealed, setRevealed] = useState(false);
  const Icon = revealed ? EyeOff : Eye;

  return (
    <InputAffix
      leading={leading}
      className={groupClassName}
      trailing={
        <button
          type="button"
          // Without this the button is in the tab order between the password field and Submit,
          // which is a keyboard user's way out of the form. It stays reachable by pointer, and the
          // browser's own reveal affordances are unaffected.
          tabIndex={-1}
          onClick={() => setRevealed((v) => !v)}
          // aria-pressed rather than a changing label alone, so the toggle reads as a toggle.
          aria-pressed={revealed}
          aria-label={revealed ? "Hide password" : "Show password"}
          className="flex size-9 items-center justify-center rounded-md text-muted-foreground transition-colors hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
        >
          <Icon className="size-[1.125rem]" aria-hidden="true" />
        </button>
      }
    >
      <Input type={revealed ? "text" : "password"} className={cn(className)} {...props} />
    </InputAffix>
  );
}
