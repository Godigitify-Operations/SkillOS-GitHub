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
  return (
    <main
      className="grid min-h-svh grid-cols-1 bg-gradient-to-br from-[#F7F9FE] to-[#F0F4FD] lg:h-svh lg:grid-cols-[780px_1fr] font-[family-name:var(--font-geist-sans)]"
    >
      {/* Hero Showcase Column: Always on the RIGHT (order 2 on desktop) */}
      <div className="hidden h-full lg:flex lg:order-2">
        <AuthHero mode={mode} illustrationSrc={heroIllustration} />
      </div>

      {/* Form Container Column: Always on the LEFT (order 1 on desktop) with clean white background and rounded right edge */}
      <div
        className="flex flex-col items-center overflow-y-auto px-4 py-2 sm:px-6 lg:px-8 bg-white lg:order-1 lg:rounded-r-[36px]"
      >
        {/* Content / Card slot with my-auto for safe vertical centering */}
        <div className="my-auto flex w-full justify-center py-1 sm:py-2">
          {children}
        </div>
      </div>
    </main>
  );
}
