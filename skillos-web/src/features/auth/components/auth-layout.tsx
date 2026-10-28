import Image from "next/image";
import { AuthHero } from "./auth-hero";

interface AuthLayoutProps {
  children: React.ReactNode;
  heroIllustration?: string;
  mode?: "signin" | "signup" | "forgot" | "create-password";
}

/**
 * Clean, lightweight 2-column layout for authentication pages.
 * - Desktop: 50/50 split (Left: AuthHero, Right: Form Container on #F8FAFC).
 * - Mobile/Tablet: Centered card with top brand logo.
 */
export function AuthLayout({ children, heroIllustration, mode }: AuthLayoutProps) {
  return (
    <main className="grid min-h-svh grid-cols-1 bg-[#F8FAFC] lg:h-svh lg:grid-cols-2">
      {/* Left Column: Hero (Desktop only) */}
      <AuthHero mode={mode} illustrationSrc={heroIllustration} />

      {/* Right Column: Form Container */}
      <div className="flex flex-col items-center justify-center overflow-y-auto px-4 py-4 sm:px-6 lg:py-4">
        {/* Mobile-only brand logo */}
        <div className="mb-4 flex justify-center lg:hidden">
          <Image
            src="/brand/techlearns-logo.png"
            alt="Techlearns"
            width={180}
            height={40}
            className="h-8 w-auto"
            priority
          />
        </div>

        {/* Content / Card slot */}
        <div className="flex w-full justify-center">
          {children}
        </div>
      </div>
    </main>
  );
}
