"use client";

import { useState } from "react";
import Image from "next/image";
import { Check, CheckCircle2, Send } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import type {
  CourseHighlightDto,
  InstructorDto,
} from "@/services/courses-api";

function getInitials(name: string): string {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? "")
    .join("");
}

function extractMetricValue(raw: string): string {
  const firstToken = raw.trim().split(/\s+/)[0];
  return firstToken || "—";
}

export function CourseInstructorCard({
  instructor,
  isHighlighted = false,
}: {
  instructor: InstructorDto | null;
  isHighlighted?: boolean;
}) {
  if (!instructor) return null;

  return (
    <section
      id="instructor"
      className={cn(
        "scroll-mt-40 rounded-2xl border bg-card p-6 shadow-2xs transition-all",
        isHighlighted
          ? "border-brand-soft-50 ring-2 ring-brand/20"
          : "border-slate-200/90",
      )}
    >
      <p className="text-[11px] font-bold uppercase tracking-wider text-brand">
        INSTRUCTOR
      </p>
      <p className="mt-0.5 text-xs font-medium text-slate-500">
        Learn from industry experts
      </p>

      <div className="mt-4 flex items-start gap-3.5">
        {instructor.avatarUrl ? (
          <div className="relative size-12 shrink-0 overflow-hidden rounded-full border border-border">
            <Image
              src={instructor.avatarUrl}
              alt={instructor.name}
              fill
              sizes="48px"
              className="object-cover"
            />
          </div>
        ) : (
          <div className="flex size-12 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-brand-deep to-brand text-sm font-extrabold text-white">
            {getInitials(instructor.name)}
          </div>
        )}

        <div className="min-w-0">
          <h4 className="truncate text-sm font-bold text-foreground">
            {instructor.name}
          </h4>
          <p className="line-clamp-1 text-xs font-medium text-muted-foreground">
            {instructor.title}
          </p>

          {instructor.isVerified && (
            <span className="mt-1.5 inline-flex items-center gap-1 rounded-full border border-status-success/25 bg-status-success-soft px-2.5 py-0.5 text-[11px] font-semibold text-status-success">
              <CheckCircle2 className="size-3" />
              <span>Verified Instructor</span>
            </span>
          )}
        </div>
      </div>

      <p className="mt-4 text-xs leading-relaxed text-slate-600">
        {instructor.bio}
      </p>

      <div className="mt-5 grid grid-cols-3 gap-2 border-t border-slate-100 pt-4 text-center">
        <div>
          <p className="text-sm font-extrabold text-foreground">
            {extractMetricValue(instructor.experienceYears)}
          </p>
          <p className="mt-0.5 text-[10px] font-medium text-slate-500">
            Years Exp.
          </p>
        </div>

        <div>
          <p className="text-sm font-extrabold text-foreground">
            {extractMetricValue(instructor.totalCourses)}
          </p>
          <p className="mt-0.5 text-[10px] font-medium text-slate-500">
            Courses
          </p>
        </div>

        <div>
          <p className="text-sm font-extrabold uppercase text-foreground">
            {extractMetricValue(instructor.totalLearners)}
          </p>
          <p className="mt-0.5 text-[10px] font-medium text-slate-500">
            Learners
          </p>
        </div>
      </div>
    </section>
  );
}

export function CourseTargetAudienceCard({
  audience,
}: {
  audience: CourseHighlightDto[];
}) {
  if (audience.length === 0) return null;

  return (
    <div className="rounded-2xl border border-slate-200/90 bg-card p-6 shadow-2xs">
      <h3 className="text-sm font-bold text-foreground">
        This course is for you if...
      </h3>

      <ul className="mt-3.5 space-y-2.5">
        {audience.map((item) => (
          <li key={item.id} className="flex items-start gap-2.5">
            <Check className="mt-0.5 size-3.5 shrink-0 text-status-success" />
            <span className="text-xs font-medium leading-relaxed text-slate-600">
              {item.title}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function CourseSupportCard() {
  const [isOpen, setIsOpen] = useState(false);
  const [question, setQuestion] = useState("");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!question.trim()) return;
    toast.info("Mentor Q&A is coming soon", {
      description: "Live academic support tickets will be available shortly.",
    });
    setQuestion("");
    setIsOpen(false);
  };

  return (
    <div className="rounded-2xl border border-border bg-card p-6 shadow-xs">
      <div>
        <h3 className="text-sm font-bold text-foreground">Have a question?</h3>
        <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
          Need help deciding if this track fits your career goals or
          prerequisites?
        </p>
      </div>

      {!isOpen ? (
        <button
          type="button"
          onClick={() => setIsOpen(true)}
          className="mt-4 flex h-10 w-full items-center justify-center rounded-xl border border-brand bg-card text-xs font-bold text-brand transition-colors hover:bg-brand-soft cursor-pointer"
        >
          Ask a Question
        </button>
      ) : (
        <form onSubmit={handleSubmit} className="mt-4 flex flex-col gap-2.5">
          <textarea
            rows={3}
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            placeholder="Ask about syllabus, prerequisites, or certification..."
            className="w-full rounded-xl border border-border bg-background p-3 text-xs text-foreground placeholder:text-muted-foreground focus:border-brand focus:bg-card focus:outline-hidden"
          />
          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => setIsOpen(false)}
              className="rounded-lg px-3 py-1.5 text-xs font-semibold text-muted-foreground hover:bg-muted cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 rounded-lg bg-brand px-3.5 py-1.5 text-xs font-bold text-white hover:bg-brand-light cursor-pointer"
            >
              <Send className="size-3.5" />
              <span>Send</span>
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
