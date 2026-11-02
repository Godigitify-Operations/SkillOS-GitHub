import Image from "next/image";

/**
 * Hero showcase panel for Techlearns SkillOS authentication.
 * Displays the high-resolution widescreen hero illustration on the right side.
 */
interface AuthHeroProps {
  illustrationSrc?: string;
  mode?: "signin" | "signup" | "forgot" | "create-password";
}

export function AuthHero({
  illustrationSrc,
}: AuthHeroProps) {
  return (
    <div className="relative hidden h-full w-full items-center justify-end overflow-hidden lg:flex">
      <div className="relative h-full w-full">
        <Image
          src={illustrationSrc || "/images/signup-hero-widescreen.jpg"}
          alt="SkillOS Onboarding - Bigger Opportunities"
          fill
          sizes="(min-width: 1024px) 65vw, 100vw"
          className="object-cover object-right"
        />
      </div>
    </div>
  );
}

