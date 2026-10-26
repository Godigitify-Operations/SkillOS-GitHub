import Image from "next/image";
import { AuthHero } from "./auth-hero";

interface AuthLayoutProps {
  children: React.ReactNode;
  heroIllustration?: string;
}

/**
 * Clean, lightweight 2-column layout for authentication pages.
 * - Desktop: 50/50 split (Left: AuthHero, Right: Form Container on #FCF9FF).
 * - Mobile/Tablet: Centered card with top brand logo.
 */
export function AuthLayout({ children, heroIllustration }: AuthLayoutProps) {
  return (
    <main className="grid min-h-svh grid-cols-1 bg-[#FCF9FF] lg:h-svh lg:grid-cols-2">
      {/* Left Column: Hero (Desktop only) */}
      <AuthHero illustrationSrc={heroIllustration} />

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
