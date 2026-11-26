import type { Metadata, Viewport } from "next";
import { Plus_Jakarta_Sans, Geist, Geist_Mono } from "next/font/google";
import { env } from "@/env";
import { Providers } from "./providers";
import "./globals.css";

const plusJakartaSans = Plus_Jakarta_Sans({
  variable: "--font-plus-jakarta-sans",
  subsets: ["latin"],
  display: "swap",
});

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
  display: "swap",
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
  display: "swap",
});

/**
 * Site-wide metadata. Routes override the parts they care about and inherit the rest.
 *
 * `metadataBase` is the piece that is easy to omit and expensive to omit: without it, Next.js
 * resolves `openGraph.images` and `alternates.canonical` relative to nothing, and crawlers drop
 * them. It comes from `SITE_URL` — see env.ts for why that one isn't `required()`.
 *
 * `title.template` means a route sets `title: "Sign in"` and the tab reads "Sign in | SkillOS",
 * so the brand can never be forgotten on a page and never doubled on the home page (`default`).
 */
export const metadata: Metadata = {
  metadataBase: new URL(env.siteUrl),
  title: {
    default: "SkillOS — Build skills through real work",
    template: "%s | SkillOS",
  },
  description:
    "Practise, complete labs, build projects and take on challenges in Techlearns SkillOS. Connect your learning to clear feedback and evidence you can carry into your Skill Passport.",
  applicationName: "SkillOS",
  alternates: { canonical: "/" },
  openGraph: {
    type: "website",
    siteName: "SkillOS",
    url: "/",
    title: "SkillOS — Build skills through real work",
    description:
      "Practise, complete labs, build projects and take on challenges in Techlearns SkillOS. Connect your learning to clear feedback and evidence you can carry into your Skill Passport.",
  },
  twitter: {
    card: "summary_large_image",
    title: "SkillOS — Build skills through real work",
    description:
      "Practise, complete labs, build projects and take on challenges in Techlearns SkillOS. Connect your learning to clear feedback and evidence you can carry into your Skill Passport.",
  },
  // Stops iOS Safari turning stray digits into phone links.
  formatDetection: { telephone: false, address: false, email: false },
};

/**
 * Separate from `metadata` because Next.js splits them: viewport, colour scheme, and theme colour
 * are a `Viewport` export, and putting them in `metadata` is silently ignored.
 *
 * `themeColor` is the logo blue (#0340E9 — see globals.css), which is what tints the browser chrome
 * on Android and the status bar on an installed PWA.
 */
export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#364DD2" },
    { media: "(prefers-color-scheme: dark)", color: "#0F1F4B" },
  ],
  colorScheme: "light dark",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en-IN"
      className={`${plusJakartaSans.variable} ${geistSans.variable} ${geistMono.variable} h-full antialiased font-sans`}
      suppressHydrationWarning
    >
      <body className="min-h-full flex flex-col bg-background text-foreground font-sans" suppressHydrationWarning>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
