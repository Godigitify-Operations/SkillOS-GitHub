import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";

function containerSizing(className?: string) {
  if (!className) return undefined;
  return className
    .split(/\s+/)
    .filter((token) => /^(?:w-|min-w-|max-w-|basis-|grow|shrink|hidden$|invisible$)/.test(token.split(":").at(-1) ?? ""))
    .join(" ");
}

/**
 * A native `<select>` styled to match `ui/input`. Native on purpose: it registers with
 * react-hook-form directly, works with the platform's own picker on phones, and needs no
 * controlled wrapper. Use `ui/select` when the options need custom rendering.
 */
export function NativeSelect({ className, ...props }: React.ComponentProps<"select">) {
  return (
    <div className={cn("relative w-full", containerSizing(className))}>
      <select
        data-slot="native-select"
        className={cn(
          "h-8 w-full min-w-0 appearance-none rounded-md border border-input bg-transparent py-1 pl-2.5 pr-9 text-base outline-none transition-colors",
          "focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50",
          "disabled:cursor-not-allowed disabled:bg-input/50 disabled:opacity-50",
          "aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 md:text-sm",
          className,
        )}
        {...props}
      />
      <ChevronDown
        aria-hidden="true"
        className="pointer-events-none absolute right-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
      />
    </div>
  );
}
