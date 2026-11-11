import { cn } from "@/lib/utils";
import { AuthHero } from "./auth-hero";

interface AuthLayoutProps {
  children: React.ReactNode;
  heroIllustration?: string;
  mode?: "signin" | "signup" | "forgot" | "create-password";
}

/**
 * Clean, lightweight 2-column layout for authentication pages.
 * - Desktop: 50/50 split (Right: AuthHero, Left: Form Container on white with rounded right edge).
 * - Mobile/Tablet: Centered card.
 */
export function AuthLayout({ children, heroIllustration, mode }: AuthLayoutProps) {
  const isSvg = heroIllustration?.endsWith(".svg");

  return (
    <main
      className={cn(
        "grid min-h-svh grid-cols-1 font-[family-name:var(--font-geist-sans)] lg:h-svh",
        mode === "signup" ? "lg:grid-cols-[minmax(540px,50%)_1fr]" : "lg:grid-cols-2",
        isSvg
          ? "bg-gradient-to-br from-[#3148D5] via-[#283EB8] to-[#1A2980]"
          : "bg-gradient-to-br from-[#F7F9FE] to-[#F0F4FD]",
      )}
    >
      {/* Hero Showcase Column: Always on the RIGHT (order 2 on desktop) */}
      <div
        className={cn(
          "hidden h-full lg:flex lg:order-2",
          isSvg && "bg-gradient-to-br from-[#3148D5] via-[#283EB8] to-[#1A2980]",
        )}
      >
        <AuthHero mode={mode} illustrationSrc={heroIllustration} />
      </div>

      {/* Form Container Column: Always on the LEFT (order 1 on desktop) with clean white background and rounded right edge */}
      <div
        className="flex flex-col items-center overflow-y-auto px-6 py-4 sm:px-8 lg:px-12 bg-white lg:order-1 lg:rounded-r-[36px] shadow-[4px_0_24px_rgba(0,0,0,0.02)]"
      >
        {/* Content / Card slot with my-auto for safe vertical centering */}
        <div className="my-auto flex w-full justify-center py-1 sm:py-2">
          {children}
        </div>
      </div>
    </main>
  );
}
