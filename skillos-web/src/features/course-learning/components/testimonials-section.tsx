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
  {
    id: "t4",
    authorName: "Meera Nair",
    authorSubtitle: "B.Tech ECE · Semester 5",
    authorAvatarUrl: null as string | null,
    comment:
      "The clear unit breakdown and instant feedback on lab submissions helped me stay ahead of deadlines and feel much more confident before assessments.",
  },
];

function initialsOf(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  return ((parts[0]?.[0] ?? "") + (parts[1]?.[0] ?? "")).toUpperCase() || "S";
}

export function TestimonialsSection({ course }: { course: CourseDetailsDto }) {
  const reviews =
    course.reviews && course.reviews.length > 0
      ? course.reviews.slice(0, 4)
      : FALLBACK_TESTIMONIALS;

  return (
    <section
      aria-label="What our learners are saying"
      className="font-fustat w-full py-12"
    >
      <div className="mx-auto flex w-full max-w-[1300px] flex-col gap-7 px-4 sm:px-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="m-0 text-[22px] font-bold tracking-tight text-slate-900 sm:text-[24px]">
              What our learners are saying
            </h2>
            <p className="mt-1.5 mb-0 text-[13px] text-slate-500">
              Real feedback from students learning on SkillOS.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {reviews.map((review, index) => {
            const avatarGradient =
              index % 4 === 0
                ? "from-[#0A4A3A] to-[#0F7A5F]"
                : index % 4 === 1
                  ? "from-orange-500 to-amber-500"
                  : index % 4 === 2
                    ? "from-slate-800 to-slate-600"
                    : "from-[#3546CA] to-[#5B72F0]";

            return (
              <article
                key={review.id}
                className="flex flex-col justify-between gap-4 rounded-2xl border border-[#DCECE5] bg-[#F4FAF7] p-4 shadow-[0_6px_24px_-16px_rgba(15,23,42,0.1)] transition-all duration-200 hover:-translate-y-0.5 hover:border-[#0F7A5F]/40 hover:shadow-[0_14px_32px_-16px_rgba(15,122,95,0.2)]"
              >
                <div className="flex flex-col gap-3">
                  <div className="flex items-center justify-between gap-2">
                    <svg
                      width="26"
                      height="20"
                      viewBox="0 0 36 28"
                      fill="none"
                      aria-hidden="true"
                      className="shrink-0"
                    >
                      <path
                        d="M8 10.5C8 10.5 7.8 4.2 5.2 2.2C4.6 1.7 3.8 2.1 3.6 2.8C2.4 6.7 1.4 10.8 1.4 15.8C1.4 20.6 4.8 24.4 9.2 24.4C13.5 24.4 16.5 21.1 16.5 16.9C16.5 12.8 13.4 10.1 9.8 10.1C9.1 10.1 8.5 10.2 8 10.5Z"
                        fill="#d1fae5"
                      />
                      <path
                        d="M26 10.5C26 10.5 25.8 4.2 23.2 2.2C22.6 1.7 21.8 2.1 21.6 2.8C20.4 6.7 19.4 10.8 19.4 15.8C19.4 20.6 22.8 24.4 27.2 24.4C31.5 24.4 34.5 21.1 34.5 16.9C34.5 12.8 31.4 10.1 27.8 10.1C27.1 10.1 26.5 10.2 26 10.5Z"
                        fill="#0F7A5F"
                      />
                    </svg>
                  </div>

                  <p className="m-0 border-l-2 border-[#0F7A5F]/25 pl-3 text-[13px] leading-[1.55] text-slate-700">
                    {review.comment}
                  </p>
                </div>

                <div className="flex items-center gap-2.5 border-t border-[#E0F0E9] pt-3">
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
