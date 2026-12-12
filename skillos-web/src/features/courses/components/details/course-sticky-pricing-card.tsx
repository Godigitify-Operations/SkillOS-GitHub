"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { ArrowRight, Award, Check, Clock, Heart, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { api } from "@/api/client";
import { comingSoon } from "@/lib/coming-soon";
import { queryKeys } from "@/lib/query/keys";
import { SIGN_IN_PATH } from "@/lib/routes";
import { getErrorMessage, isApiError } from "@/services/errors";
import type { CourseDetailsDto } from "@/services/courses-api";

interface CourseStickyPricingCardProps {
  course: CourseDetailsDto;
}

const COURSE_INCLUDES = [
  "Lifetime course access",
  "Hands-on projects & exercises",
  "Certificate of completion",
  "Downloadable resources",
  "Doubt support & community",
] as const;

function formatInr(amount: number): string {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(amount);
}

function formatCountdown(expiresAtIso: string | null): string | null {
  if (!expiresAtIso) return null;
  const diffMs = new Date(expiresAtIso).getTime() - Date.now();
  if (Number.isNaN(diffMs) || diffMs <= 0) return null;

  const totalSeconds = Math.floor(diffMs / 1000);
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const mins = Math.floor((totalSeconds % 3600) / 60);

  if (days > 0) {
    return `${days}d ${hours}h ${mins}m`;
  }
  return `${hours}h ${mins}m`;
}

export function CourseStickyPricingCard({
  course,
}: CourseStickyPricingCardProps) {
  const router = useRouter();
  const queryClient = useQueryClient();
  // Compute countdown only on the client after mount to avoid SSR hydration mismatches.
  const [countdown, setCountdown] = useState<string | null>(null);

  useEffect(() => {
    if (!course.discountExpiresAt) return;
    const update = () => setCountdown(formatCountdown(course.discountExpiresAt));
    update();
    const timer = window.setInterval(update, 30000);
    return () => window.clearInterval(timer);
  }, [course.discountExpiresAt]);

  const enrollMutation = useMutation({
    mutationFn: () => api.learnerCourses.enroll(course.slug),
    onSuccess: async () => {
      toast.success(`Enrolled in ${course.title}!`);
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: queryKeys.courseLearning.detail(course.slug),
        }),
        queryClient.invalidateQueries({
          queryKey: queryKeys.learnerCourses.enrolled(),
        }),
      ]);
      router.refresh();
    },
    onError: (err) => {
      if (isApiError(err) && err.isUnauthorized) {
        const nextUrl = `/courses/${encodeURIComponent(course.slug)}`;
        const sep = SIGN_IN_PATH.includes("?") ? "&" : "?";
        router.push(`${SIGN_IN_PATH}${sep}next=${encodeURIComponent(nextUrl)}`);
        return;
      }
      toast.error(getErrorMessage(err, "Could not enroll in this course."));
    },
  });

  const handleEnroll = () => {
    enrollMutation.mutate();
  };

  const handleWishlist = () => {
    comingSoon("Wishlist saving");
  };

  return (
    <div className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-sm">
      <h3 className="font-sans text-sm font-bold text-foreground sm:text-[15px]">
        Enroll in this Course
      </h3>

      {/* Pricing Row */}
      <div className="mt-3 flex flex-wrap items-baseline gap-2.5">
        <span className="font-sans text-3xl font-extrabold tracking-tight text-foreground">
          {formatInr(course.discountedPrice)}
        </span>
        {course.basePrice > course.discountedPrice && (
          <span className="text-sm font-medium text-slate-400 line-through">
            {formatInr(course.basePrice)}
          </span>
        )}
        {course.discountPercentage > 0 && (
          <span className="rounded-md border border-status-success/25 bg-status-success-soft px-2 py-0.5 text-[11px] font-bold text-status-success">
            {course.discountPercentage}% OFF
          </span>
        )}
      </div>

      {/* Subtle Countdown Line */}
      {countdown && (
        <div className="mt-2.5 flex items-center gap-1.5 text-xs font-medium text-ink-secondary">
          <Clock className="size-3.5 shrink-0 text-brand-accent" />
          <span>Limited Time Offer • Ends in {countdown}</span>
        </div>
      )}

      {/* CTA Buttons */}
      <div className="mt-5 flex flex-col gap-2.5">
        <button
          type="button"
          onClick={handleEnroll}
          disabled={enrollMutation.isPending}
          className="flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-brand text-sm font-semibold text-white shadow-xs transition-all hover:bg-brand-light active:scale-[0.98] disabled:opacity-60 cursor-pointer"
        >
          {enrollMutation.isPending ? (
            <>
              <Loader2 className="size-4 animate-spin" />
              <span>Enrolling...</span>
            </>
          ) : (
            <>
              <span>Enroll Now</span>
              <ArrowRight className="size-4" />
            </>
          )}
        </button>

        <button
          type="button"
          onClick={handleWishlist}
          className="flex h-10 w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 cursor-pointer sm:text-[13px]"
        >
          <Heart className="size-4 text-slate-500" />
          <span>Add to Wishlist</span>
        </button>
      </div>

      {/* Course Includes Checklist */}
      <ul className="mt-5 space-y-2.5 border-t border-slate-100 pt-5 text-xs font-medium text-slate-600">
        {COURSE_INCLUDES.map((item) => (
          <li key={item} className="flex items-center gap-2.5">
            <Check className="size-3.5 shrink-0 text-brand" />
            <span>{item}</span>
          </li>
        ))}
      </ul>

      {/* Verifiable Certificate Box matching Figma */}
      <div className="mt-5 flex items-center gap-3 rounded-xl border border-brand-soft-20 bg-brand-soft/55 p-3.5">
        <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-brand text-white shadow-2xs">
          <Award className="size-5" />
        </div>
        <div className="min-w-0">
          <p className="text-xs font-bold text-foreground">
            Verifiable Certificate
          </p>
          <p className="mt-0.5 text-[11px] leading-snug text-slate-600">
            Shareable credential upon course completion
          </p>
        </div>
      </div>
    </div>
  );
}
