import Link from "next/link";
import { Logo } from "@/components/brand/logo";
import { cn } from "@/lib/utils";
import {
  FOOTER_COLUMNS,
  FOOTER_TAGLINE,
  LEGAL_LINKS,
  SOCIAL_LINKS,
  type MarketingLink,
} from "./marketing-nav";
import { ComingSoonRow } from "./coming-soon-row";

/**
 * The public site's footer: white on the brand blue, three link columns beside the wordmark.
 *
 * A **Server Component**, unlike the header. Nothing in it has state — the rows that have no page
 * behind them push exactly that one interactive leaf (`ComingSoonRow`) across the client boundary,
 * so the twenty-one link labels, the tagline and the legal line all ship as HTML with no JavaScript
 * attached. That matters more here than anywhere else on the page: a footer is the last thing a
 * crawler reads and the last thing worth spending a bundle on.
 *
 * Shared by every marketing page through `app/(marketing)/layout.tsx`. The link data — including why
 * nearly every row is a button rather than an `<a>`, and why the social icons have no `href` — lives
 * in `marketing-nav.ts`.
 */
export function SiteFooter() {
  return (
    <footer className="bg-brand text-white">
      <div className="mx-auto max-w-[84rem] px-5 pt-14 pb-8 sm:px-8 lg:px-10 lg:pt-20 2xl:pt-24 2xl:pb-10">
        {/*
          The wordmark column is `sm:col-span-2` on the two-column breakpoint so it spans the full
          width above the link columns rather than sharing a row with one of them — at that size the
          tagline needs the whole measure, and a lone "Product" column beside it looks like the other
          two failed to render.
        */}
        <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-[minmax(0,1.15fr)_repeat(3,minmax(0,1fr))] lg:gap-8">
          <div className="flex flex-col items-start gap-5 sm:col-span-2 lg:col-span-1 lg:items-center lg:text-center">
            <Logo tone="white" className="w-44 lg:w-48" />
            <p className="max-w-sm text-sm leading-relaxed text-white/75 lg:max-w-[17rem]">
              {FOOTER_TAGLINE}
            </p>
            <SocialRow />
          </div>

          {FOOTER_COLUMNS.map((column) => (
            <nav key={column.heading} aria-label={column.heading} className="flex flex-col gap-3.5">
              {/*
                `<h2>`, and the level is not arbitrary. The footer sits outside the page's `<main>`,
                so its headings are siblings of the page's own sections rather than children of them
                — which is what lets a screen reader's landmark-and-heading list read as
                "…Frequently asked questions, Product, Explore, Company" instead of burying three
                headings under whatever section happened to come last.
              */}
              <h2 className="text-[0.9375rem] font-bold tracking-wide text-white uppercase">
                {column.heading}
              </h2>
              <ul className="flex flex-col gap-3">
                {column.links.map((link) => (
                  <li key={link.label}>
                    <FooterLink link={link} />
                  </li>
                ))}
              </ul>
            </nav>
          ))}
        </div>

        {/* `border-white/15`, not `border-border`: the token resolves to a near-black hairline that
            is invisible on this fill. */}
        <div className="mt-12 flex flex-col items-center gap-4 border-t border-white/15 pt-6 text-center text-[0.8125rem] text-white/70 lg:flex-row lg:justify-center lg:gap-8 lg:text-left">
          <p>&copy; {COPYRIGHT_YEAR} SkillOS. All rights reserved.</p>
          <ul className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2">
            {LEGAL_LINKS.map((link) => (
              <li key={link.label}>
                {link.ready ? (
                  <Link href={link.href} className={FOOTER_LINK}>
                    {link.label}
                  </Link>
                ) : (
                  <span className="text-sm text-white/60 cursor-default select-none">
                    {link.label}
                  </span>
                )}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </footer>
  );
}

/**
 * The copyright year, resolved **once per build** rather than per request.
 *
 * `new Date()` at module scope is normally the bug — it freezes at process start and a long-lived
 * server then serves a stale value. Here that is the desired behaviour and the alternative is worse:
 * reading the clock during render is a request-time API, which would opt every marketing page into
 * dynamic rendering for the sake of four digits in the footer. The value is at most one deploy stale,
 * and a site that has not been deployed since December has bigger problems than its footer year.
 */
const COPYRIGHT_YEAR = new Date().getUTCFullYear();

const FOOTER_LINK =
  "rounded-sm text-sm text-white/80 transition-colors hover:text-white focus-visible:ring-2 focus-visible:ring-white/60 focus-visible:outline-none";

function FooterLink({ link }: { link: MarketingLink }) {
  return link.ready ? (
    <Link href={link.href} className={FOOTER_LINK}>
      {link.label}
    </Link>
  ) : (
    <ComingSoonRow label={link.label} className={FOOTER_LINK} />
  );
}

/**
 * The five social icons.
 *
 * Every one is currently `href: null`, so every one renders as a button that says the profile isn't
 * linked yet — see `SOCIAL_LINKS`. The `aria-label` carries the network's name either way, because
 * the icon is the only content and `aria-hidden` on it would leave the control unnamed.
 */
function SocialRow() {
  const chip =
    "grid size-9 place-items-center rounded-full bg-white/15 text-white transition-colors hover:bg-white/25 focus-visible:ring-2 focus-visible:ring-white/60 focus-visible:outline-none";

  return (
    <ul className="flex items-center gap-2.5">
      {SOCIAL_LINKS.map(({ label, href, icon: Icon }) => (
        <li key={label}>
          {href ? (
            <a
              href={href}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={label}
              className={chip}
            >
              <Icon className="size-4" aria-hidden="true" />
            </a>
          ) : (
            <ComingSoonRow label={label} className={cn(chip)} what={`Our ${label} page`}>
              <Icon className="size-4" aria-hidden="true" />
            </ComingSoonRow>
          )}
        </li>
      ))}
    </ul>
  );
}
