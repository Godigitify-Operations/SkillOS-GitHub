import { AppSidebar } from "@/components/layout/app-sidebar";
import { Topbar } from "@/components/layout/topbar";
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar";

export function PortalShell({ children }: { children: React.ReactNode }) {
  return (
    <SidebarProvider>
      <AppSidebar />

      <SidebarInset>
        <Topbar />
        <main className="min-w-0 flex-1">
          <div className="w-full px-4 pt-1 pb-8 md:px-6 lg:px-8 lg:pb-10">
            <div className="mx-auto w-full max-w-[1320px]">
              {children}
            </div>
          </div>
        </main>
      </SidebarInset>
    </SidebarProvider>
  );
}
