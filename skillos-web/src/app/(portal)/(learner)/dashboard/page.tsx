import type { Metadata } from "next";
import { DashboardPage } from "@/features/dashboard/components/dashboard-page";

/**
 * Route file for /dashboard — where sign-in lands (see features/auth/components/signin-form.tsx).
 *
 * `(dashboard)` is a route group and contributes no URL segment; the `dashboard/` folder inside it is
 * what makes the path. The screen used to be `/`, which said nothing about what it was and left the
 * root doing double duty as both the landing page and the app. `/` is now a redirect handled in
 * proxy.ts — see lib/routes.ts.
 *
 * A thin Server Component that renders the real screen from features/. Keeping pages thin means the
 * feature code is testable and movable without touching routing, and the "use client" boundary sits
 * at the cards that need it rather than at the route. It also leaves this file able to export
 * `metadata`, which Next.js only honours in a Server Component.
 *
 * `robots: noindex` because proxy.ts bounces every anonymous request off this route to /signin — a
 * crawler can never see it, and the root layout's marketing title and canonical belong to the
 * public site rather than to a signed-in screen.
 */
export const metadata: Metadata = {
  title: "Dashboard",
  robots: { index: false, follow: false },
};

export default function Page() {
  return <DashboardPage />;
}
