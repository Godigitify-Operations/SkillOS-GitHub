"use client";

import Link from "next/link";
import {
  Sparkles,
  Rocket,
  Code2,
  Award,
  Layers,
  ArrowRight,
  Clock,
  Hammer,
} from "lucide-react";
import { useSession } from "@/lib/auth/use-session";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

const UPCOMING_MODULES = [
  {
    title: "Personalized Pathways",
    description: "AI-curated learning roadmaps tailored to your selected tech role and career milestones.",
    icon: Layers,
    badge: "In Development",
  },
  {
    title: "Interactive Coding Labs",
    description: "In-browser execution sandboxes with real-time test cases and AST analysis.",
    icon: Code2,
    badge: "In Development",
  },
  {
    title: "Skill Passport™",
    description: "Cryptographically verified proof of competencies, project builds, and benchmark scores.",
    icon: Award,
    badge: "Phase 2",
  },
  {
    title: "AI Mentorship & Reviews",
    description: "Automated architecture and code reviews tailored to enterprise engineering standards.",
    icon: Sparkles,
    badge: "Upcoming",
  },
] as const;

export function DashboardPage() {
  const { user } = useSession();

  return (
    <div className="flex flex-col gap-8 max-w-5xl mx-auto py-6 sm:py-10">
      {/* Hero Announcement Banner */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#1E293B] via-[#0F172A] to-[#090D16] p-8 sm:p-12 text-white shadow-xl border border-slate-800">
        <div className="pointer-events-none absolute -right-20 -top-20 size-72 rounded-full bg-[#3148D0]/20 blur-3xl" />
        <div className="pointer-events-none absolute -left-20 -bottom-20 size-72 rounded-full bg-indigo-500/15 blur-3xl" />

        <div className="relative z-10 flex flex-col items-start gap-4 max-w-2xl">
          <div className="inline-flex items-center gap-2 rounded-full border border-amber-400/30 bg-amber-400/10 px-3.5 py-1 text-xs font-semibold text-amber-300">
            <Hammer className="size-3.5" />
            <span>Active Development</span>
          </div>

          <h1 className="text-3xl sm:text-4xl md:text-5xl font-extrabold tracking-tight text-white leading-tight">
            Dashboard is in development phase
          </h1>

          <p className="text-sm sm:text-base text-slate-300 leading-relaxed">
            Welcome{user?.userName ? `, ${user.userName}` : ""}! We are building a high-performance learning operating system.
            Your personalized course recommendations, code execution sandboxes, and skill diagnostics are currently being prepared.
          </p>

          <div className="pt-2 flex flex-wrap items-center gap-3">
            <Link href="/onboarding">
              <Button className="h-10.5 rounded-xl bg-[#3148D0] px-5 text-xs sm:text-sm font-semibold text-white hover:bg-[#2838A6] cursor-pointer">
                Review Onboarding Details
                <ArrowRight className="size-4 ml-1.5" />
              </Button>
            </Link>
          </div>
        </div>
      </div>

      {/* Feature Preview Grid */}
      <div>
        <div className="mb-4">
          <h2 className="text-lg font-bold text-slate-900">What to expect soon</h2>
          <p className="text-xs sm:text-sm text-slate-500">
            Core learning modules currently under active construction.
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {UPCOMING_MODULES.map(({ title, description, icon: Icon, badge }) => (
            <Card
              key={title}
              className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs transition-all hover:border-slate-300 hover:shadow-sm"
            >
              <CardHeader className="p-0 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex size-10 items-center justify-center rounded-xl bg-slate-100 text-[#3148D0]">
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
    </div>
  );
}
