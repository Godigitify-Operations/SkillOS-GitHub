import { AppSidebar } from "@/components/layout/app-sidebar";
import { Topbar } from "@/components/layout/topbar";
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar";

export const dynamic = "force-dynamic";
export const revalidate = 0;

/**
 * The one shell for every signed-in screen — learner and admin alike.
 *
 * Uses shadcn `SidebarProvider` + `AppSidebar` + `SidebarInset` so the desktop sidebar
 * supports smooth icon-only collapsing (`Ctrl+B`, the header toggle, or clicking the rail)
 * while `Topbar` and `<main>` share the same `max-w-[1240px]` alignment container.
 * Below `lg`, `<MobileNav>` renders the same `AppSidebar` inside a sheet drawer.
 *
 * There is a single sidebar and a single topbar. What differs between users is only the data in
 * the sidebar: `SidebarNav` renders the rows returned by `GET /api/auth/me/permissions`, so a
 * role grant changes which rows appear without a second layout.
 *
 * No auth check here — `proxy.ts` redirects anonymous users before this renders, and the API
 * enforces the real boundary on every request.
 *
 * The `<main>` padding must match `TopbarShell` in `topbar-parts.tsx`, or the topbar stops lining
 * up with the cards underneath it.
 */
export default function PortalLayout({ children }: { children: React.ReactNode }) {
  return (
    <SidebarProvider>
      <AppSidebar />

      <SidebarInset>
        <Topbar />
        <main className="min-w-0 flex-1">
          <div className="w-full px-4 pt-1 pb-8 md:px-6 lg:px-8 lg:pb-10">
            <div className="mx-auto w-full max-w-[1240px]">
              {children}
            </div>
          </div>
        </main>
      </SidebarInset>
    </SidebarProvider>
  );
}
