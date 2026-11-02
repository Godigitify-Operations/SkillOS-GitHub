"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Hammer,
  Layers,
  Code2,
  Award,
  Sparkles,
  CheckCircle2,
  Bell,
  HelpCircle,
  ArrowRight,
  LogOut,
  RefreshCw,
  Clock,
  Compass,
} from "lucide-react";
import { useLogout, useSession } from "@/lib/auth/use-session";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { toast } from "sonner";

const UPCOMING_MODULES = [
  {
    title: "Adaptive Learning Pathways",
    description: "Curated multi-week learning roadmaps tailored dynamically to your chosen engineering role and current proficiency.",
    icon: Layers,
    iconColor: "text-blue-600 bg-blue-100/80",
    badge: "In Development",
    eta: "Coming Soon",
  },
  {
    title: "Interactive Cloud Sandboxes",
    description: "Zero-config in-browser terminal and execution environments with automated unit tests and AST similarity checks.",
    icon: Code2,
    iconColor: "text-indigo-600 bg-indigo-100/80",
    badge: "In Development",
    eta: "Coming Soon",
  },
  {
    title: "Skill Passport™ & Verified Credentials",
    description: "Cryptographically verifiable transcripts of your benchmarks, hackathon builds, and production project deliverables.",
    icon: Award,
    iconColor: "text-amber-600 bg-amber-100/80",
    badge: "Phase 2",
    eta: "Upcoming",
  },
  {
    title: "AI Mentorship & Deep-Dive Reviews",
    description: "Real-time AI copilot offering architectural suggestions, code quality diagnostics, and tailored interview drills.",
    icon: Sparkles,
    iconColor: "text-emerald-600 bg-emerald-100/80",
    badge: "Planned",
    eta: "Upcoming",
  },
] as const;

export function StudentDashboardClient() {
  const { user } = useSession();
  const logout = useLogout();

  const handleSignOut = async () => {
    toast.info("Signed out successfully.");
    await logout();
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-[#F7F9FE] via-[#EDF2FA] to-[#E9EFF8] text-slate-800 font-[family-name:var(--font-geist-sans)] flex flex-col justify-between">
      {/* 1. Portal Navigation Header */}
      <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/90 backdrop-blur-md px-4 sm:px-8 py-3.5 shadow-xs">
        <div className="mx-auto flex max-w-7xl items-center justify-between">
          {/* Brand + Portal Tag */}
          <div className="flex items-center gap-3">
            <Link href="/" className="flex items-center gap-2">
              <span className="text-xl font-bold tracking-tight text-slate-900">
                Skill<span className="text-[#3148D0]">OS</span>
              </span>
            </Link>
            <span className="hidden sm:inline-flex items-center rounded-full bg-[#3148D0]/10 px-2.5 py-0.5 text-xs font-semibold text-[#3148D0]">
              Student Portal
            </span>
          </div>

          {/* Nav Items */}
          <nav className="hidden md:flex items-center gap-6 text-xs sm:text-sm font-medium text-slate-600">
            <span className="text-[#3148D0] font-semibold cursor-default">Overview</span>
            <span className="text-slate-400 hover:text-slate-600 cursor-pointer flex items-center gap-1.5" onClick={() => toast.info("Pathways are currently in development")}>
              Pathways
              <span className="text-[10px] bg-slate-100 text-slate-500 rounded px-1 py-0.2">Soon</span>
            </span>
            <span className="text-slate-400 hover:text-slate-600 cursor-pointer flex items-center gap-1.5" onClick={() => toast.info("Practice labs are currently in development")}>
              Practice Labs
              <span className="text-[10px] bg-slate-100 text-slate-500 rounded px-1 py-0.2">Soon</span>
            </span>
            <span className="text-slate-400 hover:text-slate-600 cursor-pointer flex items-center gap-1.5" onClick={() => toast.info("Skill Passport is in development")}>
              Skill Passport™
              <span className="text-[10px] bg-slate-100 text-slate-500 rounded px-1 py-0.2">Soon</span>
            </span>
          </nav>

          {/* User Controls */}
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => toast.info("No new notifications")}
              className="flex size-9 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-500 hover:bg-slate-50 hover:text-slate-800 transition-colors cursor-pointer"
              aria-label="Notifications"
            >
              <Bell className="size-4" />
            </button>

            <button
              type="button"
              onClick={handleSignOut}
              className="flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 hover:text-slate-900 transition-colors cursor-pointer"
            >
              <LogOut className="size-3.5 text-slate-500" />
              <span className="hidden sm:inline">Sign Out</span>
            </button>
          </div>
        </div>
      </header>

      {/* 2. Main Body Content */}
      <main className="mx-auto flex w-full max-w-7xl flex-1 flex-col gap-8 px-4 sm:px-8 py-8 sm:py-10">
        {/* Hero Section */}
        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#1E293B] via-[#0F172A] to-[#0A0E1A] p-6 sm:p-10 md:p-12 text-white shadow-xl border border-slate-800">
          <div className="pointer-events-none absolute -right-24 -top-24 size-80 rounded-full bg-[#3148D0]/25 blur-3xl" />
          <div className="pointer-events-none absolute -left-20 -bottom-20 size-72 rounded-full bg-indigo-500/15 blur-3xl" />

          <div className="relative z-10 flex flex-col items-start gap-4 max-w-3xl">
            {/* Status Pill */}
            <div className="inline-flex items-center gap-2 rounded-full border border-amber-400/40 bg-amber-400/10 px-3.5 py-1 text-xs font-semibold text-amber-300">
              <Hammer className="size-3.5" />
              <span>Phase 1 · Under Active Development</span>
            </div>

            {/* Main Headline */}
            <h1 className="text-3xl sm:text-4xl md:text-5xl font-extrabold tracking-tight text-white leading-tight">
              Dashboard is in development phase
            </h1>

            {/* Subtitle */}
            <p className="text-xs sm:text-sm md:text-base text-slate-300 leading-relaxed max-w-2xl">
              Welcome{user?.userName ? `, ${user.userName}` : ""}! We are crafting an intelligent engineering learning environment for you.
              Your profile preferences have been successfully recorded, and the interactive coding sandboxes, adaptive curricula, and verified Skill Passport will be launched here shortly.
            </p>

            {/* Quick Status Badges */}
            <div className="mt-2 grid grid-cols-2 sm:grid-cols-4 gap-3 w-full max-w-2xl text-xs">
              <div className="flex items-center gap-2 rounded-xl border border-slate-700/80 bg-slate-800/60 px-3 py-2">
                <CheckCircle2 className="size-4 text-emerald-400 shrink-0" />
                <span className="text-slate-300">Profile Verified</span>
              </div>
              <div className="flex items-center gap-2 rounded-xl border border-slate-700/80 bg-slate-800/60 px-3 py-2">
                <CheckCircle2 className="size-4 text-emerald-400 shrink-0" />
                <span className="text-slate-300">Target Role Saved</span>
              </div>
              <div className="flex items-center gap-2 rounded-xl border border-slate-700/80 bg-slate-800/60 px-3 py-2">
                <Clock className="size-4 text-amber-400 shrink-0" />
                <span className="text-slate-300">Test: Skipped</span>
              </div>
              <div className="flex items-center gap-2 rounded-xl border border-slate-700/80 bg-slate-800/60 px-3 py-2">
                <Compass className="size-4 text-blue-400 shrink-0" />
                <span className="text-slate-300">Engine Calibrating</span>
              </div>
            </div>

            {/* Actions */}
            <div className="pt-3 flex flex-wrap items-center gap-3">
              <Link href="/onboarding?step=test">
                <Button className="h-10.5 rounded-lg bg-[#3148D0] px-5 text-xs sm:text-sm font-semibold text-white hover:bg-[#2838A6] cursor-pointer shadow-none">
                  Retake Diagnostic Test
                  <ArrowRight className="size-4 ml-1.5" />
                </Button>
              </Link>
              <Link href="/onboarding">
                <Button variant="outline" className="h-10.5 rounded-lg border-slate-700 bg-slate-800/70 px-4 text-xs sm:text-sm font-medium text-slate-200 hover:bg-slate-700 hover:text-white cursor-pointer shadow-none">
                  Edit Onboarding Profile
                </Button>
              </Link>
            </div>
          </div>
        </div>

        {/* 3. Upcoming Feature Showcase */}
        <div>
          <div className="mb-4">
            <h2 className="text-xl font-bold tracking-tight text-slate-900">
              Platform Modules in Progress
            </h2>
            <p className="text-xs sm:text-sm text-slate-500">
              Here is what the SkillOS engineering team is deploying next for your student cohort.
            </p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {UPCOMING_MODULES.map(({ title, description, icon: Icon, iconColor, badge, eta }) => (
              <Card
                key={title}
                className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs transition-all hover:border-slate-300 hover:shadow-sm"
              >
                <CardHeader className="p-0 space-y-3">
                  <div className="flex items-center justify-between">
                    <div className={`flex size-10 items-center justify-center rounded-xl ${iconColor}`}>
                      <Icon className="size-5" />
                    </div>
                    <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-semibold text-slate-600">
                      {badge}
                    </span>
                  </div>
                  <CardTitle className="text-sm sm:text-base font-bold text-slate-900">
                    {title}
                  </CardTitle>
                </CardHeader>
                <CardContent className="p-0 pt-2 text-xs text-slate-500 leading-relaxed">
                  {description}
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </main>

      {/* 4. Footer */}
      <footer className="border-t border-slate-200/80 bg-white/70 py-6 px-4 sm:px-8 text-center text-xs text-slate-500">
        <div className="mx-auto flex max-w-7xl flex-col sm:flex-row items-center justify-between gap-3">
          <p>© 2026 SkillOS. All rights reserved.</p>
          <div className="flex items-center gap-4">
            <Link href="/terms" className="hover:text-slate-800 transition-colors">
              Terms & Conditions
            </Link>
            <span>•</span>
            <Link href="/privacy" className="hover:text-slate-800 transition-colors">
              Privacy Policy
            </Link>
            <span>•</span>
            <a href="mailto:support@techlearns.com" className="hover:text-slate-800 transition-colors">
              Support
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
