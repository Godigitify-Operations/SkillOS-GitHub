import Link from "next/link";
import { Logo } from "@/components/brand/logo";
import { HOME_PATH } from "@/lib/routes";
import { SidebarNav } from "./sidebar-nav";
import { SidebarUser } from "./sidebar-user";

/**
 * The sidebar's chrome: wordmark, nav, profile block.
 *
 * Deliberately NOT a client component — only the two children that need interactivity are. A server
 * component here keeps the wordmark and the frame in the first HTML response, so the sidebar is
 * drawn before any JavaScript runs instead of appearing a frame late.
 *
 * The desktop `<aside>` and the mobile sheet both render this, which is what keeps one nav from
 * quietly gaining a row the other doesn't have.
 */
export function AppSidebar({ onNavigate }: { onNavigate?: () => void }) {
  return (
    <div className="flex h-full min-h-0 flex-col bg-background">
      <div className="flex shrink-0 items-center px-6 py-6">
        <Link href={HOME_PATH} onClick={onNavigate} aria-label="SkillOS — dashboard">
          <Logo className="w-40" priority />
        </Link>
      </div>

      <SidebarNav onNavigate={onNavigate} />

      {/* No rule above it any more — the block is a tinted card in the redesign, and a card with a
          border directly over it reads as two separators. */}
      <div className="shrink-0">
        <SidebarUser />
      </div>
    </div>
  );
}
