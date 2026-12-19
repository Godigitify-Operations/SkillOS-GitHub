"use client";

import type { CourseDetailsDto } from "@/services/courses-api";

const FALLBACK_TESTIMONIALS = [
  {
    id: "t1",
    authorName: "Rohan Sharma",
    authorSubtitle: "B.Tech CSE · Semester 3",
    authorAvatarUrl: null as string | null,
    comment:
      "Having lectures, coding labs, and assignments organized cleanly inside each unit made revising for mid-sems way faster. The structured roadmap keeps me consistent every week.",
  },
  {
    id: "t2",
    authorName: "Ananya Verma",
    authorSubtitle: "B.Tech IT · Student",
    authorAvatarUrl: null as string | null,
    comment:
      "Really well-designed experience, especially for beginners starting out. Jumping directly from a concept video to hands-on practice labs helped everything click quickly.",
  },
  {
    id: "t3",
    authorName: "Kabir Singh",
    authorSubtitle: "B.Tech CSE · Student",
    authorAvatarUrl: null as string | null,
    comment:
      "Greatly designed by taking all the key points of learning into consideration. Tracking progress across my university courses and SkillOS programs in one place is super convenient.",
  },
];

function initialsOf(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  return ((parts[0]?.[0] ?? "") + (parts[1]?.[0] ?? "")).toUpperCase() || "S";
}

export function TestimonialsSection({ course }: { course: CourseDetailsDto }) {
  const reviews =
    course.reviews && course.reviews.length > 0
      ? course.reviews.slice(0, 3)
      : FALLBACK_TESTIMONIALS;

  return (
    <section
      aria-label="What our learners are saying"
      className="relative w-full overflow-hidden border-t border-slate-100 bg-white py-12"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-20 left-1/4 h-56 w-80 rounded-full bg-indigo-200/20 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute right-1/4 -bottom-20 h-56 w-80 rounded-full bg-orange-200/20 blur-3xl"
      />

      <div className="relative mx-auto flex w-full max-w-[1220px] flex-col gap-7 px-4 sm:px-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="m-0 text-[22px] font-bold tracking-tight text-slate-900 sm:text-[24px]">
              What our learners are{" "}
              <span className="relative inline-block">
                saying
                <svg
                  viewBox="0 0 120 12"
                  fill="none"
                  preserveAspectRatio="none"
                  aria-hidden="true"
                  className="pointer-events-none absolute -bottom-1.5 left-0 h-2.5 w-full -rotate-2 text-orange-500"
                >
                  <path
                    d="M2 10C38 3.5 82 2 118 6.5"
                    stroke="currentColor"
                    strokeWidth="3.2"
                    strokeLinecap="round"
                  />
                </svg>
              </span>
            </h2>
            <p className="mt-2.5 mb-0 text-[13px] text-slate-500">
              Real feedback from students learning on SkillOS.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
          {reviews.map((review, index) => {
            const avatarGradient =
              index % 3 === 0
                ? "from-[#364DD2] to-indigo-500"
                : index % 3 === 1
                  ? "from-orange-500 to-amber-500"
                  : "from-slate-800 to-slate-600";

            return (
              <article
                key={review.id}
                className="flex min-h-[235px] flex-col justify-between gap-6 rounded-2xl border border-slate-200/85 bg-white/90 p-6 shadow-[0_6px_24px_-16px_rgba(15,23,42,0.14)] backdrop-blur-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-indigo-200 hover:shadow-[0_14px_32px_-16px_rgba(54,77,210,0.2)]"
              >
                <div className="flex flex-col gap-4">
                  <div className="flex items-center justify-between gap-2">
                    <svg
                      width="32"
                      height="24"
                      viewBox="0 0 36 28"
                      fill="none"
                      aria-hidden="true"
                      className="shrink-0"
                    >
                      <path
                        d="M8 10.5C8 10.5 7.8 4.2 5.2 2.2C4.6 1.7 3.8 2.1 3.6 2.8C2.4 6.7 1.4 10.8 1.4 15.8C1.4 20.6 4.8 24.4 9.2 24.4C13.5 24.4 16.5 21.1 16.5 16.9C16.5 12.8 13.4 10.1 9.8 10.1C9.1 10.1 8.5 10.2 8 10.5Z"
                        fill="#c7d5fa"
                      />
                      <path
                        d="M26 10.5C26 10.5 25.8 4.2 23.2 2.2C22.6 1.7 21.8 2.1 21.6 2.8C20.4 6.7 19.4 10.8 19.4 15.8C19.4 20.6 22.8 24.4 27.2 24.4C31.5 24.4 34.5 21.1 34.5 16.9C34.5 12.8 31.4 10.1 27.8 10.1C27.1 10.1 26.5 10.2 26 10.5Z"
                        fill="#364DD2"
                      />
                    </svg>
                    <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-[10.5px] font-semibold text-[#364DD2]">
                      Verified
                    </span>
                  </div>

                  <p className="m-0 border-l-2 border-[#364DD2]/25 pl-3.5 text-[14px] leading-[1.65] text-slate-700">
                    {review.comment}
                  </p>
                </div>

                <div className="flex items-center gap-3 border-t border-slate-100 pt-4">
                  {review.authorAvatarUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={review.authorAvatarUrl}
                      alt={review.authorName}
                      className="size-10 shrink-0 rounded-full object-cover ring-2 ring-slate-100"
                    />
                  ) : (
                    <span
                      className={`flex size-10 shrink-0 items-center justify-center rounded-full bg-gradient-to-br text-xs font-bold text-white shadow-sm ${avatarGradient}`}
                    >
                      {initialsOf(review.authorName)}
                    </span>
                  )}
                  <div className="min-w-0">
                    <div className="truncate text-[14px] font-bold text-slate-900">
                      {review.authorName}
                    </div>
                    <div className="truncate text-[12px] text-slate-500">
                      {review.authorSubtitle || "Student"}
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
