"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight, Bot, CalendarDays, Clock, MessageSquare } from "lucide-react";
import type { InstructorDto } from "@/services/courses-api";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { IconTile } from "@/components/shared/icon-tile";
import { comingSoon } from "@/lib/coming-soon";
import { getInitials } from "@/lib/initials";
import { studentSubmissionPath } from "@/lib/routes";
import { cn } from "@/lib/utils";
import type { SubmissionItem } from "@/features/submissions/data/types";
import { daysUntil, formatShortDate, primaryAction, triesLabel } from "@/features/submissions/utils/submission-format";

export function UpNextCard({ item }: { item: SubmissionItem | undefined }) {
  const [now] = useState(() => new Date());
  if (!item?.dueAt) return null;
  const days = daysUntil(item.dueAt, now);
  return (
    <section
      aria-label="Up next"
      className="flex flex-col gap-2.5 rounded-2xl bg-primary p-5 text-primary-foreground"
    >
      <div className="text-xs font-semibold tracking-wide opacity-85">UP NEXT</div>
      <div className="text-[17px] leading-6 font-bold">
        {item.code} · {item.title}
      </div>
      <div className="text-[13px] opacity-90">
        {item.kind === "lab" ? "Lab" : "Assignment"} · {item.points} points · {triesLabel(item)}
      </div>
      <div className="flex items-center gap-1.5 text-[13px] font-semibold">
        <Clock className="size-4" aria-hidden="true" />
        {days === 0 ? "Due today" : days === 1 ? "Due tomorrow" : `Due in ${days} days`} · {formatShortDate(item.dueAt)}
      </div>
      <Button
        variant="secondary"
        className="mt-1 h-11 bg-white text-sm font-bold text-primary hover:bg-white/90"
        nativeButton={false}
        render={<Link href={studentSubmissionPath(item.id)} />}
      >
        {primaryAction(item, now).label}
        <ArrowRight aria-hidden="true" />
      </Button>
    </section>
  );
}

export function DeadlinesCard({ items }: { items: SubmissionItem[] }) {
  const [now] = useState(() => new Date());
  if (items.length === 0) return null;
  return (
    <Card className="rounded-2xl">
      <CardHeader>
        <CardTitle className="text-[15px] font-bold">Deadlines</CardTitle>
      </CardHeader>
      <CardContent>
        <ul className="m-0 flex list-none flex-col gap-3 p-0">
          {items.slice(0, 4).map((item) => {
            const due = new Date(item.dueAt!);
            const soon = daysUntil(item.dueAt!, now) <= 7;
            return (
              <li key={item.id}>
                <Link href={studentSubmissionPath(item.id)} className="flex items-center gap-3 rounded-lg hover:bg-slate-50">
                  <span
                    className={cn(
                      "w-11 shrink-0 rounded-[10px] py-1.5 text-center",
                      soon ? "bg-amber-50 text-amber-800" : "bg-slate-100 text-slate-700",
                    )}
                  >
                    <span className="block text-base leading-[18px] font-extrabold">{due.getDate()}</span>
                    <span className="block text-[10px] font-bold uppercase">
                      {due.toLocaleDateString(undefined, { month: "short" })}
                    </span>
                  </span>
                  <span className="min-w-0">
                    <span className="block truncate text-[13px] font-semibold text-slate-900">
                      {item.code} · {item.title}
                    </span>
                    <span className="block text-xs text-slate-500">
                      {item.kind === "lab" ? "Lab" : "Assignment"} · {item.points} pts
                    </span>
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      </CardContent>
    </Card>
  );
}

const BUDDY_PROMPTS = ["Explain the current lesson", "Quiz me on this module", "Summarise the last module"];

export function StudyBuddyCard() {
  return (
    <Card className="rounded-2xl">
      <CardHeader className="flex items-center gap-2.5">
        <IconTile icon={Bot} tone="accent" />
        <CardTitle className="text-[15px] font-bold">AI study buddy</CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        <p className="m-0 text-[13px] leading-5 text-slate-600">
          Answers come from this course&apos;s lessons and resources. It won&apos;t solve graded work for you.
        </p>
        <div className="flex flex-wrap gap-1.5">
          {BUDDY_PROMPTS.map((prompt) => (
            <Button
              key={prompt}
              variant="outline"
              size="sm"
              className="rounded-full border-violet-200 bg-violet-50 text-violet-800 hover:bg-violet-100 hover:text-violet-900"
              onClick={() => comingSoon("The AI study buddy")}
            >
              {prompt}
            </Button>
          ))}
        </div>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            comingSoon("The AI study buddy");
          }}
        >
          <Input aria-label="Ask about this course" placeholder="Ask about this course…" className="h-11 rounded-xl bg-slate-50" />
        </form>
      </CardContent>
    </Card>
  );
}

export function InstructorCard({ instructor, officeHours }: { instructor: InstructorDto; officeHours: string | null }) {
  return (
    <Card className="rounded-2xl">
      <CardHeader>
        <CardTitle className="text-[15px] font-bold">Instructor</CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        <div className="flex items-center gap-3">
          <Avatar className="size-11">
            {instructor.avatarUrl && <AvatarImage src={instructor.avatarUrl} alt="" />}
            <AvatarFallback className="bg-orange-100 font-bold text-orange-800">{getInitials(instructor.name)}</AvatarFallback>
          </Avatar>
          <div className="min-w-0">
            <div className="text-sm font-bold text-slate-900">{instructor.name}</div>
            {instructor.title && <div className="text-xs text-slate-500">{instructor.title}</div>}
          </div>
        </div>
        {officeHours && (
          <div className="flex items-center gap-1.5 text-[13px] text-slate-600">
            <CalendarDays className="size-4" aria-hidden="true" />
            Office hours · {officeHours}
          </div>
        )}
        <Button variant="outline" size="lg" onClick={() => comingSoon("Messaging your instructor")}>
          <MessageSquare aria-hidden="true" />
          Ask a question
        </Button>
      </CardContent>
    </Card>
  );
}
