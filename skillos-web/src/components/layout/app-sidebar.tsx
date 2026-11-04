import Link from "next/link";
import Image from "next/image";
import { ChevronLeft } from "lucide-react";
import { HOME_PATH } from "@/lib/routes";
import { SidebarNav } from "./sidebar-nav";

/**
 * The sidebar's chrome matching Figma Node #338:5721:
 * - techlearns™ logo with tagline
 * - Circular collapse arrow button (<)
 * - Three navigation sections matching Figma exactly
 */
export function AppSidebar({ onNavigate }: { onNavigate?: () => void }) {
  return (
    <div className="flex h-full min-h-0 flex-col bg-[#F9F9F9]">
      {/* Brand Header (#338:5810) - 84px Height */}
      <div className="flex h-[72px] shrink-0 items-center justify-between px-5 lg:h-[84px]">
        <Link href={HOME_PATH} onClick={onNavigate} aria-label="techlearns™ — home">
          <Image
            src="/courses/techlearns-logo.svg"
            alt="techlearns™ Corporate Experience Learning"
            width={160}
            height={34}
            priority
            className="h-8.5 w-auto"
            style={{ width: "auto" }}
          />
        </Link>
        <button
          type="button"
          className="flex size-6 shrink-0 items-center justify-center rounded-full border border-slate-300 text-slate-500 transition-colors hover:bg-slate-200 cursor-pointer"
          aria-label="Collapse sidebar"
        >
          <ChevronLeft className="size-3.5" />
        </button>
      </div>

      {/* Navigation Sections */}
      <SidebarNav onNavigate={onNavigate} />
    </div>
  );
}
