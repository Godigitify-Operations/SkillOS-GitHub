import Image from "next/image";

/**
 * Hero showcase panel for Techlearns SkillOS authentication.
 * Displays the high-resolution widescreen hero illustration on sign-in/sign-up,
 * or a properly centered, themed showcase for SVG illustrations.
 */
interface AuthHeroProps {
  illustrationSrc?: string;
  mode?: "signin" | "signup" | "forgot" | "create-password";
}

export function AuthHero({
  illustrationSrc,
}: AuthHeroProps) {
  const isSvg = illustrationSrc?.endsWith(".svg");

  if (isSvg && illustrationSrc) {
    return (
      <div className="relative hidden h-full w-full flex-col items-center justify-center overflow-hidden bg-gradient-to-br from-[#3148D5] via-[#283EB8] to-[#1A2980] p-8 lg:flex xl:p-12">
        {/* Subtle decorative glowing ambient orbs */}
        <div className="pointer-events-none absolute -top-24 -right-24 size-96 rounded-full bg-white/10 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 -left-24 size-96 rounded-full bg-indigo-300/15 blur-3xl" />

        {/* Central ambient luminous glow to give contrast to SVG elements */}
        <div className="pointer-events-none absolute size-[440px] rounded-full bg-white/15 blur-2xl" />

        {/* Properly centered, scaled and contained SVG illustration */}
        <div className="relative z-10 flex w-full max-w-[480px] xl:max-w-[540px] items-center justify-center">
          <Image
            src={illustrationSrc}
            alt="SkillOS Authentication Hero"
            width={520}
            height={460}
            unoptimized
            priority
            className="h-auto max-h-[420px] xl:max-h-[480px] w-full object-contain object-center drop-shadow-[0_16px_36px_rgba(0,0,0,0.22)]"
          />
        </div>
      </div>
    );
  }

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
