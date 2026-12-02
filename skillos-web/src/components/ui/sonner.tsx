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
      style={
        {
          "--width": "420px",
          ...props.style,
        } as React.CSSProperties
      }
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
            "group/toast flex items-center has-[[data-description]]:items-start gap-3 w-full sm:w-[420px] max-w-[460px] rounded-xl border bg-white px-4 py-3.5 shadow-[0_12px_32px_-6px_rgba(15,23,42,0.12),0_2px_8px_rgba(0,0,0,0.04)] transition-all font-sans text-[13.5px]",
            "border-slate-200/90 text-slate-800"
          ),
          icon: "flex shrink-0 items-center justify-center group-has-[[data-description]]/toast:mt-0.5",
          content: "flex flex-col gap-0.5 flex-1 min-w-0 pr-1",
          title: "text-[13.5px] font-semibold text-slate-900 leading-snug",
          description: "text-[12.5px] text-slate-600 font-normal leading-relaxed",
          actionButton:
            "shrink-0 whitespace-nowrap self-center rounded-lg bg-[#3148D5] text-white text-xs font-semibold px-3 py-1.5 shadow-sm hover:bg-[#2539B8] active:scale-[0.98] transition-all ml-auto focus:outline-none focus:ring-2 focus:ring-[#3148D5]/30",
          cancelButton:
            "shrink-0 whitespace-nowrap self-center rounded-lg bg-slate-100 text-slate-700 text-xs font-medium px-3 py-1.5 hover:bg-slate-200 transition-all ml-1",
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
