import { cn } from "@/lib/utils";

interface SkillOSLogoProps {
  className?: string;
  alt?: string;
}

/**
 * Full SkillOS brand logo for light surfaces.
 */
export function SkillOSLogo({
  className,
  alt = "SkillOS",
}: SkillOSLogoProps) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src="/brand/skillos-logo.svg"
      alt={alt}
      className={cn("h-10 w-auto shrink-0 object-contain", className)}
    />
  );
}
