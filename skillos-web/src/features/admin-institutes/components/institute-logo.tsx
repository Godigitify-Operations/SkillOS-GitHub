import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { getInitials } from "@/lib/initials";
import { cn } from "@/lib/utils";

/** An institute's logo, or its initials on a brand tint when it has none (or it fails to load). */
export function InstituteLogo({ name, logoUrl, className }: { name: string; logoUrl?: string | null; className?: string }) {
  return (
    <Avatar className={cn("size-10 rounded-xl border border-border bg-white after:rounded-xl", className)}>
      {logoUrl && <AvatarImage src={logoUrl} alt="" className="rounded-xl object-contain p-1" />}
      <AvatarFallback className="rounded-xl bg-brand-tint text-xs font-bold text-brand">
        {getInitials(name)}
      </AvatarFallback>
    </Avatar>
  );
}
