import { cn } from "@/lib/utils";

interface SkillOSLogoProps {
  className?: string;
  alt?: string;
  variant?: "default" | "emerald";
}

/**
 * Full SkillOS brand logo for light surfaces.
 */
export function SkillOSLogo({
  className,
  alt = "SkillOS",
  variant = "default",
}: SkillOSLogoProps) {
  if (variant === "emerald") {
    return (
      <span
        role="img"
        aria-label={alt}
        className={cn(
          "inline-block aspect-[157/41] h-10 shrink-0 bg-[#0A4A3A]",
          className,
        )}
        style={{
          WebkitMaskImage: "url(/brand/skillos-logo.svg)",
          maskImage: "url(/brand/skillos-logo.svg)",
          WebkitMaskRepeat: "no-repeat",
          maskRepeat: "no-repeat",
          WebkitMaskSize: "contain",
          maskSize: "contain",
          WebkitMaskPosition: "left center",
          maskPosition: "left center",
        }}
      />
    );
  }

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src="/brand/skillos-logo.svg"
      alt={alt}
      className={cn("h-10 w-auto shrink-0 object-contain", className)}
    />
  );
}
