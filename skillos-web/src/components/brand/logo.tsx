import Image from "next/image";
import { cn } from "@/lib/utils";

interface Props {
  className?: string;
  priority?: boolean;
  /** `"brand"` is for light surfaces; `"white"` is for dark/brand-colored surfaces. */
  tone?: "brand" | "white";
}

export function Logo({ className, priority = false, tone = "brand" }: Props) {
  const src =
    tone === "white"
      ? "/brand/skillos-logo-dark.svg"
      : "/brand/skillos-logo.svg";

  return (
    <Image
      src={src}
      alt="SkillOS"
      width={176}
      height={44}
      priority={priority}
      className={cn("h-10 w-auto shrink-0 object-contain", className)}
      style={{ width: "auto" }}
    />
  );
}
