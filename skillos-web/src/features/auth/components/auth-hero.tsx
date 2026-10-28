import Image from "next/image";
import { cn } from "@/lib/utils";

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
  mode?: "signin" | "signup" | "forgot" | "create-password";
}

export function AuthHero({
  illustrationSrc,
  mode = "signin",
}: AuthHeroProps) {
  const isSignUp = mode === "signup";
  const effectiveIllustration =
    illustrationSrc || (isSignUp ? "/auth/writing-program-code-ai.svg" : "/auth/auth-illustration.svg");

  return (
    <div
      className="relative hidden h-full flex-col items-center justify-between overflow-hidden px-8 py-10 text-center text-white lg:flex xl:px-14 xl:py-12 bg-[#0F1F4B]"
    >
      {/* 1. Top Brand Logo — Centered */}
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
        <div
          className={cn(
            "relative flex w-full items-center justify-center",
            isSignUp ? "max-w-[480px] xl:max-w-[540px]" : "max-w-[440px] xl:max-w-[490px]",
          )}
        >
          <Image
            src={effectiveIllustration}
            alt={isSignUp ? "Start your accelerated engineering journey" : "Learning illustration"}
            width={isSignUp ? 540 : 480}
            height={isSignUp ? 540 : 320}
            unoptimized={effectiveIllustration.endsWith(".svg")}
            className={cn(
              "h-auto w-full object-contain",
              isSignUp ? "max-h-[360px] xl:max-h-[420px]" : "max-h-[300px] xl:max-h-[340px]",
            )}
            priority
          />
        </div>

        {/* Centered Headline & Subtitle */}
        <div className="space-y-2.5">
          <h2
            className={cn(
              "font-bold tracking-tight text-white",
              isSignUp
                ? "text-xl sm:text-2xl xl:text-[26px] whitespace-nowrap"
                : "max-w-md text-2xl sm:text-3xl xl:text-[32px]/[1.22]",
            )}
          >
            {isSignUp
              ? "Start your accelerated engineering journey"
              : "Your future in tech starts with one step"}
          </h2>
          {isSignUp && (
            <p className="mx-auto max-w-[540px] text-xs font-normal leading-relaxed text-white/85 sm:text-sm">
              Gain verified engineering competencies powered by
              <br className="hidden sm:inline" />{" "}
              rigorous diagnostic frameworks and tier-1 partner curriculum.
            </p>
          )}
        </div>
      </div>

      {/* 3. Bottom Stats Badge — Only for non-signup modes */}
      {!isSignUp ? (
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

          {/* Live text */}
          <p className="text-xs font-medium text-white/95 sm:text-sm">
            30k+ people joined us, now it&apos;s your turn
          </p>
        </div>
      ) : (
        <div className="h-6" />
      )}

      {/* Subtle ambient decorative gradient glow */}
      <div className="pointer-events-none absolute -bottom-24 -left-24 size-96 rounded-full bg-white/5 blur-3xl" />
      <div className="pointer-events-none absolute -top-24 -right-24 size-96 rounded-full bg-white/5 blur-3xl" />
    </div>
  );
}
