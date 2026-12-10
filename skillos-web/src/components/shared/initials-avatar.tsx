import type { CSSProperties } from "react";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { getInitials } from "@/lib/initials";
import { cn } from "@/lib/utils";

interface InitialsAvatarProps {
  /** The person's name; initials are derived from it unless `initials` is given. */
  name?: string;
  initials?: string;
  /** Background colour, e.g. a per-person colour the API assigns. */
  color?: string;
  /** Size, ring and border classes for the circle. */
  className?: string;
  /** Text size/colour classes for the letters. */
  textClassName?: string;
}

/** A coloured circle with someone's initials — the shared fallback avatar wherever there's no photo. */
export function InitialsAvatar({ name, initials, color, className, textClassName }: InitialsAvatarProps) {
  const style: CSSProperties | undefined = color ? { backgroundColor: color } : undefined;
  return (
    <Avatar className={cn("after:hidden", className)}>
      <AvatarFallback style={style} className={cn("font-semibold text-[#1E293B]", textClassName)}>
        {initials ?? getInitials(name)}
      </AvatarFallback>
    </Avatar>
  );
}
