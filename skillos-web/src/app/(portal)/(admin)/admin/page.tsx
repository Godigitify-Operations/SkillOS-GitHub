import type { Metadata } from "next";
import { AdminDashboardPage } from "@/features/admin/components/admin-dashboard-page";

/**
 * Route file for /admin — the console's landing screen.
 *
 * `(admin)` is a route group and contributes no URL segment; the `admin/` folder inside it is what
 * makes the path. A thin Server Component that renders the real screen from `features/`: keeping
 * pages thin means the feature code is testable and movable without touching routing, and the
 * "use client" boundary sits at the cards that need it rather than at the route. It also leaves this
 * file able to export `metadata`, which Next.js only honours in a Server Component.
 *
 * `robots: noindex` because proxy.ts bounces every anonymous request off this route to /signin — a
 * crawler can never see it, and the root layout's marketing title and canonical belong to the public
 * site rather than to an internal console.
 */
export const metadata: Metadata = {
  title: "Admin Console",
  robots: { index: false, follow: false },
};

export default function Page() {
  return <AdminDashboardPage />;
}
