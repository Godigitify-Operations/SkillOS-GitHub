"use client";

import { Target, Zap, Star } from "lucide-react";

export function OnboardingBenefitsFooter() {
  const benefits = [
    {
      icon: Target,
      title: "Find the right courses",
      description: "Get recommendations that match your interests and strengths.",
    },
    {
      icon: Zap,
      title: "Save time",
      description: "No more guessing. Let AI guide you to the best learning path.",
    },
    {
      icon: Star,
      title: "A better learning experience",
      description: "Learn what actually fits your goals and career aspirations.",
    },
  ];

  return (
    <footer className="w-full shrink-0 border-t border-slate-200/80 bg-white/95 pt-2.5 pb-[max(0.625rem,env(safe-area-inset-bottom))] sm:py-3.5 backdrop-blur-md overflow-x-hidden">
      <div className="mx-auto max-w-[1360px] xl:max-w-[1440px] 2xl:max-w-[1520px] px-2 sm:px-6 lg:px-8 min-w-0">
        <div className="grid grid-cols-3 divide-x divide-slate-200/80 sm:divide-slate-200 min-w-0">
          {benefits.map((b, idx) => {
            const Icon = b.icon;
            return (
              <div
                key={b.title}
                className={`flex flex-col items-center text-center gap-1.5 px-2 sm:flex-row sm:items-start sm:text-left sm:gap-3 sm:px-0 ${
                  idx > 0 ? "sm:pl-6 lg:pl-8" : ""
                } ${idx < 2 ? "sm:pr-4 lg:pr-6" : ""}`}
              >
                <div className="flex size-7 sm:size-8 shrink-0 items-center justify-center rounded-full bg-blue-50 text-[#2563EB]">
                  <Icon className="size-3.5 sm:size-4 stroke-[2.2]" />
                </div>
                <div className="space-y-0.5 min-w-0">
                  <h4 className="text-[11px] leading-tight font-semibold text-slate-700 sm:text-[13px] sm:text-slate-800">
                    {b.title}
                  </h4>
                  <p className="hidden sm:block text-[11.5px] leading-relaxed text-slate-500">
                    {b.description}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </footer>
  );
}
