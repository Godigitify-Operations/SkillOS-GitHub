import { PortalShell } from "@/components/layout/portal-shell";

/**
 * The shell for portal screens (admin, institute-admin, mentor).
 *
 * Uses shadcn `SidebarProvider` + `AppSidebar` + `SidebarInset` so the desktop sidebar
 * supports smooth icon-only collapsing (`Ctrl+B`, the header toggle, or clicking the rail)
 * while `Topbar` and `<main>` share the same alignment container.
 * Below `lg`, `<MobileNav>` renders the same `AppSidebar` inside a sheet drawer.
 *
 * No auth check here — `proxy.ts` redirects anonymous users before this renders, and the API
 * enforces the real boundary on every request.
 */
export default function PortalLayout({ children }: { children: React.ReactNode }) {
  return <PortalShell>{children}</PortalShell>;
}
