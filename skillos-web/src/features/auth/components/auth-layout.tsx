import { cn } from "@/lib/utils";
import { AuthHero } from "./auth-hero";

interface AuthLayoutProps {
  children: React.ReactNode;
  heroIllustration?: string;
  mode?: "signin" | "signup" | "forgot" | "create-password";
}

/**
 * Clean, lightweight 2-column layout for authentication pages.
 * - Desktop: 2-column split (Left: Form Container on white, Right: framed Box containing AuthHero carousel).
 * - Mobile/Tablet: Centered card.
 */
export function AuthLayout({ children, heroIllustration, mode }: AuthLayoutProps) {
  const isSvg = heroIllustration?.endsWith(".svg");
  const heroBg = isSvg
    ? "bg-gradient-to-br from-[#3148D5] via-[#283EB8] to-[#1A2980]"
    : "bg-[#00248F]";

  return (
    <main
      className="grid min-h-svh w-full max-w-full overflow-hidden grid-cols-1 font-[family-name:var(--font-geist-sans)] lg:h-svh lg:grid-cols-[45%_55%] bg-white"
    >
      {/* Hero Showcase Column: Always on the RIGHT (order 2 on desktop) with framed white padding */}
      <div
        className="hidden h-full lg:flex lg:order-2 items-center justify-center p-3 sm:p-4 lg:p-5 xl:p-6 overflow-hidden bg-white"
      >
        {/* Box Container holding the Carousel Images */}
        <div
          className={cn(
            "relative flex h-full w-full max-w-[820px] xl:max-w-[880px] flex-col items-center justify-center overflow-hidden rounded-[24px] lg:rounded-[32px]",
            heroBg,
          )}
        >
          <AuthHero mode={mode} illustrationSrc={heroIllustration} />
        </div>
      </div>

      {/* Form Container Column: Always on the LEFT (order 1 on desktop) with clean white background */}
      <div
        className="flex flex-col items-center overflow-y-auto no-scrollbar px-6 py-4 sm:px-8 lg:px-12 bg-white lg:order-1 z-10"
      >
        {/* Content / Card slot with my-auto for safe vertical centering */}
        <div className="my-auto flex w-full justify-center py-1 sm:py-2">
          {children}
        </div>
      </div>
    </main>
  );
}
