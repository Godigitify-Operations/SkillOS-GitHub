import { AppSidebar } from "@/components/layout/app-sidebar";
import { Topbar } from "@/components/layout/topbar";

export const dynamic = "force-dynamic";
export const revalidate = 0;

/**
 * The one shell for every signed-in screen — learner and admin alike.
 *
 * There is a single sidebar and a single topbar. What differs between users is only the data in the
 * sidebar: `SidebarNav` filters `APP_NAV` through the permissions `GET /api/users/me/permissions`
 * returns, so a role grant changes which rows appear without a second layout.
 *
 * No auth check here — `proxy.ts` redirects anonymous users before this renders, and the API
 * enforces the real boundary on every request.
 *
 * The sidebar is `sticky h-svh` rather than `fixed`, so it stays a flex sibling and the main column
 * needs no matching margin; below `lg` `<MobileNav>` renders the same component in a sheet.
 * `min-w-0` on the main column stops one wide child from scrolling the whole page sideways.
 *
 * The `<main>` padding must match `TopbarShell` in topbar-parts.tsx, or the topbar stops lining up
 * with the cards underneath it.
 */
export default function PortalLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-svh bg-[#F6F9FE]">
      <aside className="sticky top-0 hidden h-svh w-[265px] shrink-0 border-r border-black/[0.06] bg-[#F9F9F9] lg:block">
        <AppSidebar />
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <Topbar />
        <main className="min-w-0 flex-1">
          <div className="w-full px-4 pt-1 pb-8 md:px-6 lg:px-8 lg:pb-10">
            <div className="mx-auto w-full max-w-[1120px]">
              {children}
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}
