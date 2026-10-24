"use client";

import { Award, BookOpen, ClipboardCheck, FlaskConical } from "lucide-react";
import { useSession } from "@/lib/auth/use-session";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

/**
 * The learner portal's home.
 *
 * The learning modules (pathways, practice, labs, assessments, Passport) have no endpoints yet, so
 * each card shows the honest empty state the spec requires a learner to be able to tell apart —
 * "No work assigned" is not "Not submitted", and neither is "No verified evidence yet" (§17.3).
 * Replace a card's body with its query when that module's API lands; the layout already has a slot.
 */
const SECTIONS = [
  { title: "Pathways", icon: BookOpen, empty: "No pathway chosen yet." },
  { title: "Practice & labs", icon: FlaskConical, empty: "No work assigned." },
  { title: "Assessments", icon: ClipboardCheck, empty: "No assessments scheduled." },
  { title: "Skill Passport", icon: Award, empty: "No verified evidence yet." },
] as const;

export function DashboardPage() {
  const { user, isPending } = useSession();

  return (
    <div className="flex flex-col gap-6">
      <section className="rounded-2xl bg-brand-deep p-8 text-white">
        {isPending ? (
          <Skeleton className="h-9 w-64 bg-white/20" />
        ) : (
          <h1 className="text-3xl font-bold tracking-tight">Welcome, {user?.userName ?? "learner"}</h1>
        )}
        <p className="mt-2 max-w-xl text-white/80">
          Choose a target role, practise, build real work and collect evidence you can share through
          your Skill Passport.
        </p>
      </section>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {SECTIONS.map(({ title, icon: Icon, empty }) => (
          <Card key={title}>
            <CardHeader>
              <Icon className="size-5 text-brand" aria-hidden="true" />
              <CardTitle>{title}</CardTitle>
              <CardDescription>{empty}</CardDescription>
            </CardHeader>
            <CardContent />
          </Card>
        ))}
      </div>
    </div>
  );
}
