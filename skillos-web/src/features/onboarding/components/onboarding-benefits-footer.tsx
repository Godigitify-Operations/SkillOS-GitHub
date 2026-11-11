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
    <footer className="w-full shrink-0 border-t border-slate-200/80 bg-white/95 py-1.5 sm:py-2 backdrop-blur-md overflow-x-hidden">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 min-w-0">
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
                <div className="flex size-6 shrink-0 items-center justify-center text-[#2563EB] pt-0.5">
                  <Icon className="size-5 stroke-[2.2]" />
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
