import { cn } from "@/lib/utils";

interface TechlearnsLogoProps {
  className?: string;
  alt?: string;
}

/**
 * Full Techlearns logo rendered in brand blue (`bg-brand`) via CSS mask over
 * `/logo/Techlearns_Logo_white.png` so it renders cleanly on light surfaces.
 */
export function TechlearnsLogo({
  className,
  alt = "techlearns™ Corporate Experience Learning",
}: TechlearnsLogoProps) {
  return (
    <span
      role="img"
      aria-label={alt}
      className={cn(
        "inline-block aspect-[868/218] shrink-0 bg-brand",
        className,
      )}
      style={{
        WebkitMaskImage: "url('/logo/Techlearns_Logo_white.png')",
        maskImage: "url('/logo/Techlearns_Logo_white.png')",
        WebkitMaskSize: "contain",
        maskSize: "contain",
        WebkitMaskRepeat: "no-repeat",
        maskRepeat: "no-repeat",
        WebkitMaskPosition: "center",
        maskPosition: "center",
      }}
    />
  );
}
