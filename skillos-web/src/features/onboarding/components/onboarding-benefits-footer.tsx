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
    <footer className="w-full shrink-0 border-t border-slate-200/80 bg-white/95 py-2.5 sm:py-3.5 backdrop-blur-md overflow-x-hidden">
      <div className="mx-auto max-w-[1360px] xl:max-w-[1440px] 2xl:max-w-[1520px] px-4 sm:px-6 lg:px-8 min-w-0">
        <div className="grid grid-cols-1 divide-y divide-slate-200 sm:grid-cols-3 sm:divide-y-0 sm:divide-x sm:divide-slate-200 min-w-0">
          {benefits.map((b, idx) => {
            const Icon = b.icon;
            return (
              <div
                key={b.title}
                className={`flex items-start gap-3 ${
                  idx > 0 ? "pt-3 sm:pt-0 sm:pl-8" : ""
                } ${idx < 2 ? "sm:pr-6" : ""}`}
              >
                <div className="flex size-7.5 sm:size-8 shrink-0 items-center justify-center rounded-full bg-blue-50 text-[#2563EB]">
                  <Icon className="size-4 stroke-[2.2]" />
                </div>
                <div className="space-y-0.5">
                  <h4 className="text-[13px] font-semibold text-slate-800">
                    {b.title}
                  </h4>
                  <p className="text-[11.5px] leading-relaxed text-slate-500">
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
