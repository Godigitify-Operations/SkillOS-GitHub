import Image from "next/image";
import { BrandShowcase } from "./brand-showcase";

interface Props {
  title?: string;
  subtitle?: string;
  showLogo?: boolean;
  children: React.ReactNode;
}

/**
 * The two-pane shell for authentication screens:
 * - Left Pane: Brand Showcase (#5B2D91) with social badge, headline, and Figma illustration
 * - Right Pane: Form panel (#FCF9FF) with a clean, focused 457px max-width card
 *
 * Fully responsive: Stacks on mobile/tablet and displays 50/50 split on desktop (lg+).
 */
export function AuthShell({ title, subtitle, showLogo: _showLogo = false, children }: Props) {
  return (
    <main className="grid min-h-svh grid-cols-1 bg-[#FCF9FF] lg:h-svh lg:grid-cols-2">
      {/* Left Showcase (Desktop only) */}
      <BrandShowcase />

      {/* Right Form Container */}
      <div className="flex flex-col items-center justify-center overflow-y-auto px-6 py-10 sm:px-12">
        <div className="w-full max-w-[457px]">
          {/* Mobile-only logo display */}
          <div className="mb-6 flex justify-center lg:hidden">
            <Image
              src="/brand/techlearns-logo.png"
              alt="Techlearns"
              width={200}
              height={44}
              className="h-9 w-auto"
              priority
            />
          </div>

          {/* Optional header when passed directly to shell */}
          {title && (
            <div className="mb-6 flex flex-col gap-1 text-center">
              <h1 className="text-2xl font-semibold tracking-tight text-[#202020] sm:text-3xl">
                {title}
              </h1>
              {subtitle && <p className="text-sm text-[#84818A]">{subtitle}</p>}
            </div>
          )}

          {/* Form Content */}
          <div className="rounded-2xl border border-neutral-100/80 bg-white p-6 shadow-[0_4px_24px_rgba(0,0,0,0.03)] sm:p-10">
            {children}
          </div>
        </div>
      </div>
    </main>
  );
}
