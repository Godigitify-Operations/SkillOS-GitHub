"use client";

import { useTheme } from "next-themes";
import { Toaster as Sonner, type ToasterProps } from "sonner";
import { CheckCircle2, AlertCircle, Info, AlertTriangle, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

export function Toaster({ className, ...props }: ToasterProps) {
  const { theme = "system" } = useTheme();

  return (
    <Sonner
      theme={theme as ToasterProps["theme"]}
      className={cn("toaster group", className)}
      icons={{
        success: <CheckCircle2 className="size-5 text-emerald-600 shrink-0 stroke-[2.2]" />,
        info: <Info className="size-5 text-[#3148D5] shrink-0 stroke-[2.2]" />,
        warning: <AlertTriangle className="size-5 text-amber-500 shrink-0 stroke-[2.2]" />,
        error: <AlertCircle className="size-5 text-rose-500 shrink-0 stroke-[2.2]" />,
        loading: <Loader2 className="size-5 text-[#3148D5] shrink-0 animate-spin stroke-[2.2]" />,
      }}
      toastOptions={{
        unstyled: true,
        classNames: {
          toast: cn(
            "flex min-h-[54px] items-center gap-3 w-auto max-w-[420px] rounded-lg border bg-white px-5 py-4 shadow-[0_12px_32px_-6px_rgba(15,23,42,0.12),0_1px_3px_rgba(0,0,0,0.04)] transition-all font-sans text-[13.5px] font-medium",
            "border-slate-200/90 text-slate-800"
          ),
          title: "text-[13.5px] font-medium text-slate-800 leading-tight",
          description: "text-xs text-slate-500 font-normal leading-tight mt-1",
          actionButton:
            "rounded-lg bg-[#3148D5] text-white text-xs font-medium px-2.5 py-1 hover:bg-[#2539B8] transition-colors ml-2",
          cancelButton:
            "rounded-lg bg-slate-100 text-slate-700 text-xs font-medium px-2.5 py-1 hover:bg-slate-200 transition-colors ml-1",
          success: "!border-emerald-200/90 !bg-white",
          error: "!border-rose-200/90 !bg-white",
          info: "!border-indigo-200/90 !bg-white",
          warning: "!border-amber-200/90 !bg-white",
        },
      }}
      {...props}
    />
  );
}
