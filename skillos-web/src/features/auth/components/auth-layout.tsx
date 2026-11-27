import Link from "next/link";
import Image from "next/image";
import { cn } from "@/lib/utils";
import { AuthHero } from "./auth-hero";

interface AuthLayoutProps {
  children: React.ReactNode;
  heroIllustration?: string;
  mode?: "signin" | "signup" | "forgot" | "create-password";
}

/**
 * Clean, responsive 2-column layout for authentication pages.
 * - Desktop: 2-column split (Left: form container on pure white, Right: framed rounded box containing AuthHero showcase).
 * - Mobile/Tablet: Centered card with top brand logo.
 */
export function AuthLayout({ children, heroIllustration, mode }: AuthLayoutProps) {
  const isPasswordRecovery =
    Boolean(heroIllustration) ||
    mode === "forgot" ||
    mode === "create-password";

  const isSvg = heroIllustration?.endsWith(".svg");
  const heroBg = isSvg
    ? "bg-gradient-to-br from-[#3148D5] via-[#283EB8] to-[#1A2980]"
    : "bg-[#00248F]";

  return (
    <main
      className="min-h-dvh w-full max-w-full overflow-x-hidden bg-white font-[family-name:var(--font-geist-sans)] lg:h-svh lg:grid lg:grid-cols-[45%_55%] lg:overflow-hidden relative"
    >
      {/* Curvy gradient shades in corners/edges for password recovery (not whole screen, clean white base) */}
      {isPasswordRecovery && (
        <div className="pointer-events-none absolute inset-0 overflow-hidden z-0">
          {/* Top-left organic curvy gradient wave */}
          <svg
            className="absolute -top-12 -left-12 w-[520px] h-[520px] opacity-75"
            viewBox="0 0 520 520"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
          >
            <defs>
              <linearGradient id="curve-grad-top" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#D2E3FC" stopOpacity="0.85" />
                <stop offset="45%" stopColor="#E8F0FE" stopOpacity="0.5" />
                <stop offset="85%" stopColor="#F5F8FF" stopOpacity="0.1" />
                <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
              </linearGradient>
              <linearGradient id="curve-grad-top-inner" x1="20%" y1="0%" x2="80%" y2="100%">
                <stop offset="0%" stopColor="#BFD7FE" stopOpacity="0.65" />
                <stop offset="50%" stopColor="#E1ECFE" stopOpacity="0.3" />
                <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
              </linearGradient>
            </defs>
            <path
              d="M0,0 L420,0 C380,160 330,290 230,370 C140,440 60,420 0,380 Z"
              fill="url(#curve-grad-top)"
            />
            <path
              d="M0,0 L310,0 C280,120 220,230 140,290 C70,340 20,320 0,280 Z"
              fill="url(#curve-grad-top-inner)"
            />
          </svg>

          {/* Bottom-left smooth curvy gradient wave */}
          <svg
            className="absolute -bottom-10 -left-10 w-[560px] h-[400px] opacity-70"
            viewBox="0 0 560 400"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
          >
            <defs>
              <linearGradient id="curve-grad-bottom" x1="0%" y1="100%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="#D4E4FC" stopOpacity="0.75" />
                <stop offset="50%" stopColor="#E9F2FE" stopOpacity="0.35" />
                <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
              </linearGradient>
            </defs>
            <path
              d="M0,400 L0,170 C100,150 200,220 300,200 C390,180 440,120 520,150 L560,400 Z"
              fill="url(#curve-grad-bottom)"
            />
          </svg>

          {/* Top-right subtle curvy gradient accent */}
          <svg
            className="absolute -top-12 -right-12 w-[460px] h-[460px] opacity-55"
            viewBox="0 0 460 460"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
          >
            <defs>
              <linearGradient id="curve-grad-right" x1="100%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stopColor="#D8E7FD" stopOpacity="0.65" />
                <stop offset="55%" stopColor="#EEF4FE" stopOpacity="0.25" />
                <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
              </linearGradient>
            </defs>
            <path
              d="M460,0 L180,0 C220,130 290,240 370,300 C420,340 450,330 460,310 Z"
              fill="url(#curve-grad-right)"
            />
          </svg>

          {/* Soft ambient corner blur orbs for smooth seamless transition */}
          <div className="absolute -top-24 -left-24 size-80 rounded-full bg-[#364DD2]/8 blur-2xl" />
          <div className="absolute -bottom-24 -left-20 size-80 rounded-full bg-[#5B72F0]/8 blur-2xl" />
          <div className="absolute -top-20 -right-20 size-72 rounded-full bg-[#38BDF8]/8 blur-2xl" />
        </div>
      )}

      {/* Hero Showcase Column: Always on the RIGHT (order 2 on desktop) with framed white/themed padding */}
      <div
        className={cn(
          "hidden h-full lg:flex lg:order-2 items-center justify-center p-3 sm:p-4 lg:p-5 xl:p-6 overflow-hidden z-10",
          isPasswordRecovery ? "bg-transparent" : "bg-white",
        )}
      >
        {/* Box Container holding Hero graphic or carousel */}
        <div
          className={cn(
            "relative flex w-full aspect-[1800/1580] max-h-[calc(100svh-2.5rem)] xl:max-h-[calc(100svh-3.5rem)] max-w-[820px] xl:max-w-[880px] 2xl:max-w-[960px] flex-col items-center justify-center overflow-hidden rounded-[24px] lg:rounded-[32px]",
            heroBg,
          )}
        >
          <AuthHero mode={mode} illustrationSrc={heroIllustration} />
        </div>
      </div>

      {/* Form Container Column: Always on the LEFT (order 1 on desktop) */}
      <div
        className={cn(
          "flex min-h-dvh w-full flex-col justify-between overflow-y-auto overflow-x-hidden px-4 py-4 sm:px-8 lg:h-svh lg:px-12 lg:order-1 z-10",
          isPasswordRecovery ? "bg-transparent" : "bg-white",
        )}
      >
        {/* Mobile-only brand logo (hidden on desktop where hero showcase is visible) */}
        <div className="w-full flex items-center justify-center max-w-[430px] mx-auto pt-3 pb-2 lg:hidden">
          <Link
            href="/"
            aria-label="Techlearns — Home"
            className="inline-flex items-center transition-opacity hover:opacity-85 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3148D0] rounded-md"
          >
            <Image
              src="/brand/techlearns-logo.svg"
              alt="Techlearns"
              width={180}
              height={32}
              priority
              className="h-8 w-auto object-contain"
            />
          </Link>
        </div>

        {/* Desktop top spacer to balance vertical centering without top-left logo */}
        <div className="hidden lg:block w-full max-w-[440px] mx-auto pt-4" />

        {/* Content / Card slot with my-auto for safe vertical centering */}
        <div className="my-auto flex w-full max-w-full justify-center py-2 sm:py-6">
          {children}
        </div>

        {/* Bottom spacer to keep the card centered vertically */}
        <div className="w-full max-w-[440px] mx-auto pb-4" />
      </div>
    </main>
  );
}
