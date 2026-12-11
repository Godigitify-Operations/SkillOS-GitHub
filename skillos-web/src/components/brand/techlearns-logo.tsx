import { cn } from "@/lib/utils";

interface TechlearnsLogoProps {
  className?: string;
  alt?: string;
}

/**
 * Full SkillOS brand logo for light surfaces.
 */
export function TechlearnsLogo({
  className,
  alt = "SkillOS",
}: TechlearnsLogoProps) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src="/SkillOS Logo & Fav icon/Brand Logo.svg"
      alt={alt}
      className={cn("h-10 w-auto shrink-0 object-contain", className)}
    />
  );
}
