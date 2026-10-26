import Image from "next/image";

/**
 * Left hero showcase panel for Techlearns SkillOS.
 * Matches design exact:
 * 1. Techlearns logo at middle top
 * 2. Big central upward-learning illustration
 * 3. Centered headline: "Your future in tech starts with one step"
 * 4. Centered stats badge: "30k+ people joined us, now it's your turn"
 */
interface AuthHeroProps {
  illustrationSrc?: string;
}

export function AuthHero({ illustrationSrc = "/auth/auth-illustration.svg" }: AuthHeroProps) {
  return (
    <div className="relative hidden h-full flex-col items-center justify-between overflow-hidden bg-[#5B2D91] px-8 py-10 text-center text-white lg:flex xl:px-14 xl:py-12">
      {/* 1. Top Brand Logo — Slightly smaller & Centered */}
      <div className="z-10 flex w-full justify-center pt-2">
        <Image
          src="/brand/techlearns-logo.png"
          alt="Techlearns"
          width={240}
          height={70}
          className="h-9 w-auto brightness-0 invert sm:h-12"
          priority
        />
      </div>

      {/* 2. Middle Content Area (Illustration + Headline) */}
      <div className="z-10 my-auto flex w-full flex-col items-center justify-center gap-6 py-2 xl:gap-8">
        {/* Central 3D Illustration */}
        <div className="relative flex w-full max-w-[440px] items-center justify-center xl:max-w-[490px]">
          <Image
            src={illustrationSrc}
            alt="Learning illustration"
            width={480}
            height={300}
            className="h-auto max-h-[300px] w-full object-contain xl:max-h-[340px]"
            priority
          />
        </div>

        {/* Centered Headline */}
        <h2 className="max-w-md text-3xl font-semibold tracking-tight text-white sm:text-4xl xl:text-[32px]/[1.22]">
          Your future in tech starts with one step
        </h2>
      </div>

      {/* 3. Bottom Stats Badge — Built manually with avatar circles & live text */}
      <div className="z-10 flex items-center justify-center gap-3 pb-2">
        {/* Overlapping Avatar Circles */}
        <div className="flex -space-x-2.5">
          <div className="relative size-8 overflow-hidden rounded-full ring-2 ring-white shadow-sm sm:size-8">
            <Image
              src="/auth/avatar-1.png"
              alt="Community member"
              fill
              sizes="28px"
              className="object-cover"
            />
          </div>
          <div className="relative size-8 overflow-hidden rounded-full ring-2 ring-white shadow-sm sm:size-8">
            <Image
              src="/auth/avatar-2.png"
              alt="Community member"
              fill
              sizes="28px"
              className="object-cover"
            />
          </div>
          <div className="relative size-8 overflow-hidden rounded-full ring-2 ring-white shadow-sm sm:size-8">
            <Image
              src="/auth/avatar-3.png"
              alt="Community member"
              fill
              sizes="28px"
              className="object-cover"
            />
          </div>
        </div>

        {/* Live Poppins text */}
        <p className="text-xs font-medium text-white/95 sm:text-sm">
          30k+ people joined us, now it&apos;s your turn
        </p>
      </div>

      {/* Subtle ambient decorative gradient glow */}
      <div className="pointer-events-none absolute -bottom-24 -left-24 size-96 rounded-full bg-white/5 blur-3xl" />
      <div className="pointer-events-none absolute -top-24 -right-24 size-96 rounded-full bg-white/5 blur-3xl" />
    </div>
  );
}
