import { AppSidebar } from "@/components/layout/app-sidebar";
import { Topbar } from "@/components/layout/topbar";
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar";

export const dynamic = "force-dynamic";
export const revalidate = 0;

/**
 * The one shell for every signed-in screen — learner and admin alike.
 *
 * Uses shadcn `SidebarProvider` + `AppSidebar` + `SidebarInset` so the desktop sidebar
 * supports smooth icon-only collapsing (`Ctrl+B` or the header toggle) while `Topbar`
 * and `<main>` share the same `max-w-[1240px]` alignment container.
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
