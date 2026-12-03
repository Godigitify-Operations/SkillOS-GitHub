"use client";

import { useState } from "react";
import { Menu } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";

/**
 * A sidebar as a drawer, below `lg`.
 *
 * `onNavigate` closes the sheet after a row is chosen. Without it the drawer stays open over the
 * page you just navigated to, because a client-side route change doesn't unmount the dialog.
 *
 * The title is visually hidden rather than absent: Base UI's dialog wants a labelled popup, and a
 * screen reader announcing "dialog" with no name is the failure mode.
 *
 * ## `sidebar` is a component, not children
 *
 * The topbar hands this the very component the layout's desktop `<aside>` renders — `AppSidebar` —
 * which is what guarantees the drawer and the column are the same nav rather than two lists that
 * agree today. Passing rendered children instead would mean each caller wiring
 * `onNavigate` through by hand, and a caller that forgot would leave the drawer open on every tap.
 * The prop type is the contract: anything placed here must accept `onNavigate`.
 */
export function MobileNav({
  sidebar: Sidebar,
}: {
  sidebar: React.ComponentType<{ onNavigate?: () => void }>;
}) {
  const [open, setOpen] = useState(false);

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <Button
        variant="ghost"
        size="icon-lg"
        aria-label="Open navigation"
        className="lg:hidden"
        onClick={() => setOpen(true)}
      >
        <Menu className="size-5" />
      </Button>
      <SheetContent side="left" className="w-[17rem] gap-0 p-0 sm:max-w-[17rem] [&>button]:text-white/80 [&>button]:hover:bg-white/10 [&>button]:hover:text-white">
        <SheetTitle className="sr-only">Navigation</SheetTitle>
        <Sidebar onNavigate={() => setOpen(false)} />
      </SheetContent>
    </Sheet>
  );
}
