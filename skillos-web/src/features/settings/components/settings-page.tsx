"use client";

import { useState } from "react";
import { cn } from "@/lib/utils";
import { ProfileSection } from "./profile-section";
import { SecuritySection } from "./security-section";
import { LearningSection } from "./learning-section";
import { NotificationsSection } from "./notifications-section";
import { PrivacySection } from "./privacy-section";
import { LanguageSection } from "./language-section";

type SectionKey = "profile" | "security" | "learning" | "notify" | "privacy" | "language";

const SECTIONS: { key: SectionKey; label: string; hint: string; render: () => React.ReactNode }[] = [
  { key: "profile", label: "Profile", hint: "Photo and basic details", render: () => <ProfileSection /> },
  { key: "security", label: "Password & security", hint: "Password, sign-in, devices", render: () => <SecuritySection /> },
  { key: "learning", label: "Learning profile", hint: "Goals and preferences", render: () => <LearningSection /> },
  { key: "notify", label: "Notifications", hint: "Email and in-app", render: () => <NotificationsSection /> },
  { key: "privacy", label: "Skill Passport & privacy", hint: "Who sees what", render: () => <PrivacySection /> },
  { key: "language", label: "Language & account", hint: "English or Hindi", render: () => <LanguageSection /> },
];

/**
 * Student Settings. Sections that have an API behind them save for real (headline, learning
 * profile, passport visibility); the rest say "coming soon" rather than pretend to save.
 */
export function SettingsPage() {
  const [active, setActive] = useState<SectionKey>("profile");
  const current = SECTIONS.find((s) => s.key === active) ?? SECTIONS[0];

  return (
    <div className="flex max-w-[1200px] flex-col gap-5 pb-12">
      <div>
        <h1 className="m-0 text-[28px] font-extrabold tracking-[-0.3px] text-slate-900">Settings</h1>
        <p className="mt-1.5 mb-0 text-sm text-slate-600">Your profile, sign-in and how SkillOS keeps in touch.</p>
      </div>

      <div className="flex flex-wrap items-start gap-6">
        <nav
          aria-label="Settings sections"
          className="flex max-w-[260px] min-w-0 flex-[1_1_220px] flex-col gap-0.5 rounded-2xl border border-slate-200 bg-white p-2 max-md:max-w-none"
        >
          {SECTIONS.map((section) => {
            const on = section.key === active;
            return (
              <button
                key={section.key}
                type="button"
                aria-current={on ? "true" : undefined}
                onClick={() => setActive(section.key)}
                className={cn(
                  "cursor-pointer rounded-xl px-3.5 py-2.5 text-left transition-colors",
                  on ? "bg-[#E8EDFF]" : "hover:bg-slate-50",
                )}
              >
                <div className={cn("text-sm font-semibold", on ? "text-[#2838A6]" : "text-slate-900")}>
                  {section.label}
                </div>
                <div className="text-xs text-slate-500">{section.hint}</div>
              </button>
            );
          })}
        </nav>

        <div className="flex min-w-0 flex-[999_1_560px] flex-col gap-5" key={current.key}>
          {current.render()}
        </div>
      </div>
    </div>
  );
}
