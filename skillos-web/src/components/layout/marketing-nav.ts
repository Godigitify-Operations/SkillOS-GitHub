import { REGISTER_PATH, SIGN_IN_PATH } from "@/lib/routes";
import {
  FacebookIcon,
  InstagramIcon,
  LinkedInIcon,
  XIcon,
  type SocialIconComponent,
} from "@/components/brand/social-icons";

/**
 * The public site's navigation — header links, footer columns, social row and legal line.
 *
 * One file because the header and the footer overlap, and a link that exists twice with two `href`s
 * will eventually point two different places.
 *
 * ## `ready`
 *
 * A row with `ready: false` renders as a `<button>` that says the page is coming (`lib/coming-soon.ts`)
 * instead of a `<Link>` to a 404; its `href` records where the screen *will* live. Flip it to `true`
 * the moment the page ships. The audience rows point at sections of the landing page, which exist.
 */

export interface MarketingLink {
  label: string;
  /** Where the screen WILL live. Only followed when `ready`. */
  href: string;
  /** Has a publicly reachable page behind it. */
  ready: boolean;
}

/* ------------------------------------------------------------------ header */

export const HEADER_LINKS: readonly MarketingLink[] = [
  { label: "For Learners", href: "/#learners", ready: true },
  { label: "For Faculty", href: "/#faculty", ready: true },
  { label: "For Campuses", href: "/#campuses", ready: true },
  { label: "For Employers", href: "/#employers", ready: true },
] as const;

/** The two buttons at the end of the header bar, for a visitor with no session. */
export const SIGN_IN_LINK = { label: "Login", href: SIGN_IN_PATH } as const;
export const SIGN_UP_LINK = { label: "Start practising", href: REGISTER_PATH } as const;

/* ------------------------------------------------------------------ footer */

export interface MarketingLinkColumn {
  heading: string;
  links: readonly MarketingLink[];
}

export const FOOTER_COLUMNS: readonly MarketingLinkColumn[] = [
  {
    heading: "SkillOS",
    links: [
      { label: "How it works", href: "/#how-it-works", ready: true },
      { label: "Pathways", href: "/pathways", ready: false },
      { label: "Practice", href: "/practice", ready: false },
      { label: "Labs", href: "/labs", ready: false },
    ],
  },
  {
    heading: "Skill Passport",
    links: [
      { label: "My Passport", href: "/passport", ready: false },
      { label: "Verify a credential", href: "/verify", ready: false },
    ],
  },
  {
    heading: "Account",
    links: [
      { label: "Sign in", href: SIGN_IN_PATH, ready: true },
      { label: "Create an account", href: REGISTER_PATH, ready: true },
    ],
  },
] as const;

/** The legal row — the links a jurisdiction expects in a footer, and the first that must become real. */
export const LEGAL_LINKS: readonly MarketingLink[] = [
  { label: "Privacy Policy", href: "/privacy", ready: false },
  { label: "Terms of Service", href: "/terms", ready: false },
  { label: "Cookies Policy", href: "/cookies", ready: false },
] as const;

/**
 * The social row.
 *
 * Every `href` is `null` until the brand's verified profiles are confirmed — a null renders the icon
 * as a disabled control with a toast, and a guessed handle either 404s or sends visitors to somebody
 * else's page.
 *
 * The icons are NOT from `lucide-react`, which removed every brand mark in version 1 — see
 * `components/brand/social-icons.tsx`.
 */
export interface SocialLink {
  label: string;
  href: string | null;
  icon: SocialIconComponent;
}

export const SOCIAL_LINKS: readonly SocialLink[] = [
  { label: "Facebook", href: null, icon: FacebookIcon },
  { label: "X", href: null, icon: XIcon },
  { label: "Instagram", href: null, icon: InstagramIcon },
  { label: "LinkedIn", href: null, icon: LinkedInIcon },
] as const;

/** The paragraph under the footer's wordmark. */
export const FOOTER_TAGLINE =
  "Build skills through real work. Practise, complete labs, build projects and carry the evidence into your Skill Passport.";
