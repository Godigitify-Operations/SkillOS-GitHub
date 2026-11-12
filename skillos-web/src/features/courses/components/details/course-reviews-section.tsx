import Image from "next/image";
import { Star } from "lucide-react";
import type { ReviewDto } from "@/services/courses-api";

interface CourseReviewsSectionProps {
  averageRating: number;
  totalRatings: number;
  reviews: ReviewDto[];
}

function getInitials(name: string): string {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}

export function CourseReviewsSection({
  averageRating,
  totalRatings,
  reviews,
}: CourseReviewsSectionProps) {
  const filledStars = Math.max(0, Math.min(5, Math.round(averageRating)));

  return (
    <section
      id="reviews"
      className="scroll-mt-40 rounded-2xl border border-border bg-card p-6 shadow-xs sm:p-7"
    >
      <div className="flex flex-col gap-4 border-b border-border pb-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="font-sans text-lg font-bold tracking-tight text-foreground sm:text-xl">
            Learner Reviews
          </h2>
          <p className="mt-1 text-xs text-muted-foreground sm:text-sm">
            Verified feedback from engineers who completed this track.
          </p>
        </div>

        <div className="flex items-center gap-3 rounded-xl border border-status-warning/40 bg-status-warning-soft/75 px-4 py-2.5">
          <span className="text-2xl font-extrabold text-foreground">
            {averageRating.toFixed(1)}
          </span>
          <div>
            <div className="flex items-center gap-0.5">
              {Array.from({ length: 5 }).map((_, i) => (
                <Star
                  key={i}
                  className={
                    i < filledStars
                      ? "size-3.5 fill-status-warning text-status-warning"
                      : "size-3.5 text-slate-300"
                  }
                />
              ))}
            </div>
            <p className="mt-0.5 text-[11px] font-semibold text-muted-foreground">
              {totalRatings.toLocaleString("en-US")} ratings
            </p>
          </div>
        </div>
      </div>

      <div className="mt-5 grid grid-cols-1 gap-4">
        {reviews.length === 0 ? (
          <p className="rounded-xl border border-dashed border-border bg-background px-5 py-6 text-center text-xs text-muted-foreground">
            No learner reviews have been published for this course yet.
          </p>
        ) : (
          reviews.map((review) => {
            const safeRating = Math.max(0, Math.min(5, Math.round(review.rating)));
            return (
              <article
                key={review.id}
                className="rounded-xl border border-border bg-background p-5"
              >
                <div className="flex items-center gap-3">
                  {review.authorAvatarUrl ? (
                    <div className="relative size-11 shrink-0 overflow-hidden rounded-full border border-border">
                      <Image
                        src={review.authorAvatarUrl}
                        alt={review.authorName}
                        fill
                        sizes="44px"
                        className="object-cover"
                      />
                    </div>
                  ) : (
                    <div className="flex size-11 shrink-0 items-center justify-center rounded-full bg-brand text-xs font-bold text-white">
                      {getInitials(review.authorName)}
                    </div>
                  )}

                  <div>
                    <h3 className="text-sm font-bold text-foreground">
                      {review.authorName}
                    </h3>
                    <p className="text-xs font-medium text-muted-foreground">
                      {review.authorSubtitle}
                    </p>
                  </div>
                </div>

                <div className="mt-3 flex items-center gap-1">
                  {Array.from({ length: safeRating }).map((_, idx) => (
                    <Star
                      key={idx}
                      className="size-3.5 fill-status-warning text-status-warning"
                    />
                  ))}
                </div>

                <p className="mt-2.5 text-xs leading-relaxed text-ink-secondary sm:text-sm">
                  &ldquo;{review.comment}&rdquo;
                </p>
              </article>
            );
          })
        )}
      </div>
    </section>
  );
}
