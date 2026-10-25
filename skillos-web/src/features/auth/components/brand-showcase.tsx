import Image from "next/image";

/**
 * The left brand showcase panel for Techlearns SkillOS authentication.
 * Faithfully matches Figma frame "sign in" (Node 1:2 in file WtCEOIgu3f0VgVfEkYHfAI).
 *
 * Features:
 * - Brand royal purple background (#5B2D91)
 * - Techlearns brand logo
 * - Community social proof badge ("30k+ people joined us, now it’s your turn")
 * - Punchy hero headline ("Your future in tech starts with one step")
 * - High-fidelity illustration from Figma (auth-illustration.svg)
 */
export function BrandShowcase() {
  return (
    <div className="relative hidden h-full flex-col justify-between overflow-hidden bg-[#5B2D91] p-10 text-white lg:flex xl:p-14">
      {/* Top Brand Logo */}
      <div className="z-10">
        <Image
          src="/brand/techlearns-logo.png"
          alt="Techlearns"
          width={220}
          height={48}
          className="h-9 w-auto brightness-0 invert"
          priority
        />
      </div>

      {/* Main Content Area */}
      <div className="z-10 my-auto flex flex-col gap-6 py-6 xl:gap-8">
        {/* Social Proof Badge */}
        <div className="inline-flex w-fit items-center gap-3 rounded-full border border-white/20 bg-white/10 px-4 py-2 backdrop-blur-md">
          <div className="flex -space-x-2">
            <span className="inline-block size-6 rounded-full bg-amber-400 ring-2 ring-[#5B2D91]" />
            <span className="inline-block size-6 rounded-full bg-emerald-400 ring-2 ring-[#5B2D91]" />
            <span className="inline-block size-6 rounded-full bg-sky-400 ring-2 ring-[#5B2D91]" />
          </div>
          <span className="text-xs font-medium tracking-wide text-white/90 sm:text-sm">
            30k+ people joined us, now it’s your turn
          </span>
        </div>

        {/* Headline */}
        <h2 className="max-w-md text-3xl font-medium tracking-tight text-white xl:text-[36px]/[1.25]">
          Your future in tech starts with one step
        </h2>

        {/* Figma Illustration */}
        <div className="relative mt-2 flex w-full max-w-[420px] items-center justify-center">
          <Image
            src="/auth/auth-illustration.svg"
            alt="Learning illustration"
            width={410}
            height={290}
            className="h-auto max-h-[320px] w-full object-contain drop-shadow-sm"
            priority
          />
        </div>
      </div>

      {/* Subtle Bottom Attribution */}
      <div className="z-10 text-xs text-white/60">
        <span>&copy; {new Date().getFullYear()} Techlearns SkillOS. All rights reserved.</span>
      </div>

      {/* Subtle ambient decorative gradient */}
      <div className="pointer-events-none absolute -bottom-24 -left-24 size-96 rounded-full bg-white/5 blur-3xl" />
      <div className="pointer-events-none absolute -top-24 -right-24 size-96 rounded-full bg-white/5 blur-3xl" />
    </div>
  );
}
