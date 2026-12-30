"use client";

import { useRouter, useSearchParams } from "next/navigation";
import {
  Bell,
  Eye,
  GraduationCap,
  Languages,
  ShieldCheck,
  User,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Skeleton } from "@/components/ui/skeleton";
import { SkeletonScreen } from "@/components/shared/skeleton-screen";
import { PortalProfileSection, ProfileSection } from "./profile-section";
import { SecuritySection } from "./security-section";
import { LearningSection } from "./learning-section";
import { NotificationsSection } from "./notifications-section";
import { PrivacySection } from "./privacy-section";
import { LanguageSection } from "./language-section";
import { SettingsSectionSkeleton } from "./settings-parts";

type SectionKey = "profile" | "security" | "learning" | "notify" | "privacy" | "language";

const SECTIONS: {
  key: SectionKey;
  label: string;
  hint: string;
  Icon: React.ComponentType<{ className?: string }>;
  render: () => React.ReactNode;
}[] = [
    {
      key: "profile",
      label: "Profile",
      hint: "Photo and basic details",
      Icon: User,
      render: () => <ProfileSection />,
    },
    {
      key: "security",
      label: "Password & security",
      hint: "Password, sign-in, devices",
      Icon: ShieldCheck,
      render: () => <SecuritySection />,
    },
    {
      key: "learning",
      label: "Learning profile",
      hint: "Goals and preferences",
      Icon: GraduationCap,
      render: () => <LearningSection />,
    },
    {
      key: "notify",
      label: "Notifications",
      hint: "Email and in-app",
      Icon: Bell,
      render: () => <NotificationsSection />,
    },
    {
      key: "privacy",
      label: "Skill Passport & privacy",
      hint: "Who sees what",
      Icon: Eye,
      render: () => <PrivacySection />,
    },
    {
      key: "language",
      label: "Language & account",
      hint: "English or Hindi",
      Icon: Languages,
      render: () => <LanguageSection />,
    },
  ];

function isSectionKey(value: string | null): value is SectionKey {
  return SECTIONS.some((s) => s.key === value);
}

export function SettingsPageSkeleton({ portalMode = false }: { portalMode?: boolean }) {
  const rowCount = portalMode ? 3 : 6;
  return (
    <SkeletonScreen label="Loading settings" className="flex w-full flex-col gap-6 pb-12">
      {/* Header */}
      <div className="min-w-0">
        <Skeleton className="h-8 w-36 rounded-lg sm:h-9" />
        <Skeleton className="mt-2 h-4 w-80 max-w-full rounded-md" />
      </div>

      <div className="grid grid-cols-1 items-start gap-6 md:grid-cols-[272px_minmax(0,1fr)]">
        {/* Left Section Nav */}
        <div className="flex flex-col gap-1 rounded-2xl border border-slate-200/80 bg-white p-2 shadow-2xs md:sticky md:top-24">
          {Array.from({ length: rowCount }).map((_, idx) => (
            <div
              key={idx}
              className={cn(
                "flex items-center gap-3 rounded-xl px-3 py-2.5",
                idx === 0 && "bg-[#E8EDFF]",
              )}
            >
              <Skeleton className="size-8 shrink-0 rounded-lg" />
              <div className="min-w-0 flex-1 space-y-1.5">
                <Skeleton className="h-3.5 w-28 rounded" />
                <Skeleton className="h-3 w-36 max-w-full rounded" />
              </div>
            </div>
          ))}
        </div>

        {/* Active Section Content */}
        <div className="flex min-w-0 flex-col gap-5">
          <SettingsSectionSkeleton variant="profile" />
        </div>
      </div>
    </SkeletonScreen>
  );
}

/**
 * Student Settings. Sections that have an API behind them save for real (headline, learning
 * profile, passport visibility); the rest say "coming soon" rather than pretend to save.
 */
export function SettingsPage({
  portalMode = false,
  defaultTab = "profile",
}: {
  portalMode?: boolean;
  defaultTab?: SectionKey;
} = {}) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const visibleSections = portalMode
    ? SECTIONS.filter(
      (s) => s.key !== "learning" && s.key !== "privacy" && s.key !== "language",
    ).map((s) => {
      if (s.key === "profile") return { ...s, render: () => <PortalProfileSection /> };
      if (s.key === "security") return { ...s, render: () => <SecuritySection portalMode /> };
      return s;
    })
    : SECTIONS;
  const tabParam = searchParams.get("tab");
  const active: SectionKey =
    isSectionKey(tabParam) && visibleSections.some((s) => s.key === tabParam)
      ? tabParam
      : visibleSections.some((s) => s.key === defaultTab)
        ? defaultTab
        : "profile";
  const current = visibleSections.find((s) => s.key === active) ?? visibleSections[0];

  const handleSelect = (key: SectionKey) => {
    const next = new URLSearchParams(searchParams.toString());
    if (key === "profile") {
      next.delete("tab");
    } else {
      next.set("tab", key);
    }
    const qs = next.toString();
    router.replace(qs ? `?${qs}` : "?", { scroll: false });
  };

  return (
    <div className="flex w-full flex-col gap-6 pb-12">
      {/* Header */}
      <div className="min-w-0">
        <h1 className="m-0 text-2xl font-extrabold tracking-[-0.02em] text-slate-900 sm:text-[28px]">
          {portalMode ? "Profile & Settings" : "Settings"}
        </h1>
        <p className="mt-1 mb-0 text-xs text-slate-600 sm:text-sm">
          {portalMode
            ? "Manage your profile and sign-in security."
            : "Manage your profile, sign-in security, learning goals, and privacy."}
        </p>
      </div>

      <div className="grid grid-cols-1 items-start gap-6 md:grid-cols-[272px_minmax(0,1fr)]">
        {/* Left Section Nav */}
        <nav
          aria-label="Settings sections"
          className="flex flex-col gap-1 rounded-2xl border border-slate-200/80 bg-white p-2 shadow-2xs md:sticky md:top-24"
        >
          {visibleSections.map((section) => {
            const on = section.key === active;
            const Icon = section.Icon;
            return (
              <button
                key={section.key}
                type="button"
                aria-current={on ? "true" : undefined}
                onClick={() => handleSelect(section.key)}
                className={cn(
                  "flex cursor-pointer items-center gap-3 rounded-xl px-3 py-2.5 text-left transition-all",
                  on
                    ? "bg-[#E8EDFF] shadow-2xs"
                    : "hover:bg-slate-50",
                )}
              >
                <span
                  className={cn(
                    "flex size-8 shrink-0 items-center justify-center rounded-lg transition-colors",
                    on
                      ? "bg-[#3546CA] text-white"
                      : "bg-slate-100 text-slate-600",
                  )}
                >
                  <Icon className="size-4" />
                </span>
                <div className="min-w-0 flex-1">
                  <div
                    className={cn(
                      "truncate text-[13px] font-semibold",
                      on ? "text-[#2838A6]" : "text-slate-900",
                    )}
                  >
                    {section.label}
                  </div>
                  <div className="truncate text-[11px] text-slate-500">
                    {section.hint}
                  </div>
                </div>
              </button>
            );
          })}
        </nav>

        {/* Active Section Content */}
        <div className="flex min-w-0 flex-col gap-5" key={current.key}>
          {current.render()}
        </div>
      </div>
    </div>
  );
}
