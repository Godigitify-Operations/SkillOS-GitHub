import { Logo } from "@/components/brand/logo";
import { cn } from "@/lib/utils";
import { BrandShowcase } from "./brand-showcase";

interface Props {
  title: string;
  subtitle: string;
  /** On by default. /register turns it off per its mockup — a longer form has more to fit. */
  showLogo?: boolean;
  children: React.ReactNode;
}

/**
 * The two-pane shell every auth screen sits in: artwork left, form right.
 *
 * **Stays a Server Component.** Nothing here needs state, so the artwork, logo and `<h1>` arrive as
 * HTML in the first response — which is what makes these pages indexable and lets `metadata` live on
 * the route. Only the form crosses into the client.
 *
 * Proportions are from the mockup (1440x1024 split 770/670, hence `1.15fr 1fr`; 510px content
 * column). Vertical sizes are not fixed at those values — `auth-fit` scales them with viewport
 * height so the column fits a laptop without scrolling. See globals.css.
 *
 * Two things that look cosmetic and aren't:
 *
 *   `lg:my-auto`, not `justify-center` — identical until the content outgrows the pane, when
 *     `justify-center` centres the overflow too and puts the logo where no scrollbar can reach it.
 *     Auto margins resolve to zero instead, so it falls back to top-aligned and scrolls.
 *   `lg:h-svh` — the showcase measures itself against this height via size containment, so the grid
 *     must give it a determinate one or the artwork collapses.
 */
export function AuthShell({ title, subtitle, showLogo = true, children }: Props) {
  return (
    <main className="grid min-h-svh grid-cols-1 lg:h-svh lg:grid-cols-[1.15fr_1fr]">
      <BrandShowcase />

      <div className="auth-fit flex flex-col items-center overflow-y-auto px-6 py-[calc(var(--auth-u,1rem)*1.5)] sm:px-10">
        <div className="w-full max-w-[31.875rem] lg:my-auto">
          <div className="flex flex-col items-center text-center">
            {/* The only above-the-fold image at every breakpoint, so the only one worth preloading. */}
            {showLogo && <Logo priority className="w-[var(--auth-logo,18.75rem)] max-w-full" />}

            {/* The margin is the gap BELOW the logo, so it goes with it — unconditional, it opens
                dead space above the heading on screens that have no mark. */}
            <div
              className={cn(
                "flex flex-col gap-[calc(var(--auth-u,1rem)*0.5)]",
                showLogo && "mt-[calc(var(--auth-u,1rem)*2.5)]",
              )}
            >
              <h1 className="text-[length:var(--auth-title,2.5rem)]/[1.15] font-bold tracking-tight">
                {title}
              </h1>
              <p className="text-muted-foreground">{subtitle}</p>
            </div>
          </div>

          <div className="mt-[calc(var(--auth-u,1rem)*2.2)]">{children}</div>
        </div>
      </div>
    </main>
  );
}
