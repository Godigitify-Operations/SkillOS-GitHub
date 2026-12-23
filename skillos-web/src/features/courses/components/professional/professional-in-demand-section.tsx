"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { Check, ChevronLeft, ChevronRight, Heart, Star, Users } from "lucide-react";
import { useCourses, useEnrolledCourses } from "../../hooks/use-courses";
import { courseDetailsPath } from "@/lib/routes";

const FALLBACK_BANNERS = [
  "/courses/course-dsa-thumb.webp",
  "/courses/default-course-banner.jpg",
  "/courses/default-course-banner-alt.jpg",
  "/courses/courses-hero-banner.webp",
];

const CARD_GRADIENTS = [
  "from-blue-600 to-indigo-800",
  "from-indigo-600 to-purple-800",
  "from-violet-600 to-fuchsia-800",
  "from-blue-700 to-cyan-800",
];

function WarpGridCanvas({
  containerRef,
}: {
  containerRef: React.RefObject<HTMLElement | null>;
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let width = 0;
    let height = 0;
    let dpr = 1;
    let rafId: number | null = null;

    const pointer = { x: -9999, y: -9999, targetX: -9999, targetY: -9999, active: 0, targetActive: 0 };

    const resize = () => {
      const rect = container.getBoundingClientRect();
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = rect.width;
      height = rect.height;
      canvas.width = Math.max(1, Math.floor(width * dpr));
      canvas.height = Math.max(1, Math.floor(height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      draw();
    };

    const warpPoint = (gx: number, gy: number) => {
      if (reducedMotion || pointer.active <= 0.005) return { x: gx, y: gy };
      const dx = gx - pointer.x;
      const dy = gy - pointer.y;
      const dist = Math.hypot(dx, dy);
      const radius = 210;
      if (dist >= radius || dist < 0.001) return { x: gx, y: gy };
      const falloff = Math.pow(1 - dist / radius, 2);
      const strength = 28 * pointer.active * falloff;
      return {
        x: gx + (dx / dist) * strength,
        y: gy + (dy / dist) * strength,
      };
    };

    const draw = () => {
      ctx.clearRect(0, 0, width, height);
      if (width === 0 || height === 0) return;

      const spacing = 44;
      const cols = Math.ceil(width / spacing) + 1;
      const rows = Math.ceil(height / spacing) + 1;

      // Subtle cursor glow when hovering
      if (pointer.active > 0.01) {
        const grad = ctx.createRadialGradient(
          pointer.x,
          pointer.y,
          0,
          pointer.x,
          pointer.y,
          240,
        );
        grad.addColorStop(0, `rgba(249, 115, 22, ${0.2 * pointer.active})`);
        grad.addColorStop(0.5, `rgba(99, 102, 241, ${0.14 * pointer.active})`);
        grad.addColorStop(1, "rgba(0, 0, 0, 0)");
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, width, height);
      }

      // Compute warped mesh vertices
      const points: { x: number; y: number }[][] = [];
      for (let r = 0; r <= rows; r++) {
        const row: { x: number; y: number }[] = [];
        for (let c = 0; c <= cols; c++) {
          row.push(warpPoint(c * spacing, r * spacing));
        }
        points.push(row);
      }

      ctx.lineWidth = 1;

      // Vertical mesh lines (indigo -> orange blend across width)
      for (let c = 0; c <= cols; c++) {
        const t = c / Math.max(1, cols);
        ctx.strokeStyle =
          t > 0.55
            ? `rgba(251, 146, 60, ${0.14 + 0.14 * pointer.active})`
            : `rgba(129, 140, 248, ${0.15 + 0.14 * pointer.active})`;
        ctx.beginPath();
        for (let r = 0; r <= rows; r++) {
          const p = points[r][c];
          if (r === 0) ctx.moveTo(p.x, p.y);
          else ctx.lineTo(p.x, p.y);
        }
        ctx.stroke();
      }

      // Horizontal mesh lines
      for (let r = 0; r <= rows; r++) {
        const t = r / Math.max(1, rows);
        ctx.strokeStyle =
          t > 0.55
            ? `rgba(251, 146, 60, ${0.13 + 0.14 * pointer.active})`
            : `rgba(129, 140, 248, ${0.14 + 0.14 * pointer.active})`;
        ctx.beginPath();
        for (let c = 0; c <= cols; c++) {
          const p = points[r][c];
          if (c === 0) ctx.moveTo(p.x, p.y);
          else ctx.lineTo(p.x, p.y);
        }
        ctx.stroke();
      }
    };

    const tick = () => {
      pointer.x += (pointer.targetX - pointer.x) * 0.18;
      pointer.y += (pointer.targetY - pointer.y) * 0.18;
      pointer.active += (pointer.targetActive - pointer.active) * 0.14;
      draw();

      const settled =
        Math.abs(pointer.targetActive - pointer.active) < 0.004 &&
        pointer.targetActive === 0 &&
        pointer.active < 0.005;

      if (!settled) {
        rafId = requestAnimationFrame(tick);
      } else {
        pointer.active = 0;
        draw();
        rafId = null;
      }
    };

    const startLoop = () => {
      if (rafId === null) {
        rafId = requestAnimationFrame(tick);
      }
    };

    const handleMove = (e: MouseEvent) => {
      if (reducedMotion) return;
      const rect = container.getBoundingClientRect();
      pointer.targetX = e.clientX - rect.left;
      pointer.targetY = e.clientY - rect.top;
      if (pointer.active < 0.01) {
        pointer.x = pointer.targetX;
        pointer.y = pointer.targetY;
      }
      pointer.targetActive = 1;
      startLoop();
    };

    const handleLeave = () => {
      pointer.targetActive = 0;
      startLoop();
    };

    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(container);
    container.addEventListener("mousemove", handleMove);
    container.addEventListener("mouseleave", handleLeave);

    return () => {
      ro.disconnect();
      container.removeEventListener("mousemove", handleMove);
      container.removeEventListener("mouseleave", handleLeave);
      if (rafId !== null) cancelAnimationFrame(rafId);
    };
  }, [containerRef]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 size-full [mask-image:radial-gradient(ellipse_85%_80%_at_50%_50%,black_45%,transparent_100%)]"
    />
  );
}

/**
 * Career Roadmaps Section:
 * Full-bleed dark blue/black/orange section with interactive hover grid-warp
 * and a 4-card horizontal carousel.
 */
export function ProfessionalInDemandSection() {
  const sectionRef = useRef<HTMLElement | null>(null);
  const [likedIds, setLikedIds] = useState<Set<string>>(() => new Set());
  const [startIndex, setStartIndex] = useState(0);

  const { data: coursesData, isLoading } = useCourses({
    page: 1,
    pageSize: 100,
    sortBy: "createdAt",
    sortDirection: "desc",
  });
  const { data: enrolledDtos = [] } = useEnrolledCourses();

  const enrolledCourseIds = useMemo(
    () => new Set(enrolledDtos.map((dto) => dto.id)),
    [enrolledDtos],
  );

  const toggleLike = (courseId: string) => {
    setLikedIds((prev) => {
      const next = new Set(prev);
      if (next.has(courseId)) next.delete(courseId);
      else next.add(courseId);
      return next;
    });
  };

  const roadmaps = useMemo(() => {
    const items = coursesData?.items ?? [];
    return [...items]
      .sort(
        (a, b) =>
          b.totalLearners - a.totalLearners ||
          Number(b.averageRating) - Number(a.averageRating),
      )
      .slice(0, 12);
  }, [coursesData]);

  if (!isLoading && roadmaps.length === 0) {
    return null;
  }

  const maxStartIndex = Math.max(0, roadmaps.length - 4);
  const safeStartIndex = Math.min(startIndex, maxStartIndex);
  const canPrev = safeStartIndex > 0;
  const canNext = safeStartIndex < maxStartIndex;

  return (
    <section
      ref={sectionRef}
      aria-label="Job-ready career roadmaps"
      className="relative mx-[calc(50%-50vw)] w-screen overflow-hidden bg-gradient-to-br from-[#070B14] via-[#132043] to-[#3B1706] px-4 py-12 sm:px-6 sm:py-14"
    >
      {/* Blended dark blue, black & dark orange ambient glows */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 -left-24 size-96 rounded-full bg-[#1E3A8A]/35 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-24 -bottom-24 size-96 rounded-full bg-orange-700/30 blur-3xl"
      />

      {/* Interactive Hover Grid Warp Mesh */}
      <WarpGridCanvas containerRef={sectionRef} />

      <div className="relative z-10 mx-auto w-full max-w-[1160px]">
        {/* Centered Heading */}
        <div className="mx-auto max-w-2xl text-center">
          {/* <span className="inline-flex items-center gap-1.5 rounded-full border border-orange-400/30 bg-orange-500/10 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-orange-300">
            <span className="size-1.5 rounded-full bg-orange-400" />
            Curated Career Tracks
          </span> */}
          <h2 className="mt-3 text-2xl font-bold tracking-tight text-white sm:text-3xl">
            Job-ready career{" "}
            <span className="relative inline-block">
              roadmaps
              <svg
                viewBox="0 0 120 12"
                fill="none"
                preserveAspectRatio="none"
                aria-hidden="true"
                className="pointer-events-none absolute -bottom-1.5 left-0 h-2.5 w-full -rotate-2 text-orange-400"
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
          <p className="mt-2.5 text-sm leading-relaxed text-slate-200/90 sm:text-[15px]">
            Structured, end-to-end learning paths built to take you from core fundamentals to
            production engineering roles.
          </p>
        </div>

        {/* Course Carousel */}
        {isLoading ? (
          <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
            {Array.from({ length: 4 }).map((_, idx) => (
              <div
                key={idx}
                className="h-[380px] animate-pulse rounded-[16px] border border-white/15 bg-white/10"
              />
            ))}
          </div>
        ) : (
          <div className="relative mt-8">
            {canPrev && (
              <button
                type="button"
                onClick={() => setStartIndex((i) => Math.max(0, i - 1))}
                aria-label="Previous roadmap course"
                className="hidden lg:flex absolute -left-5 top-1/2 z-10 size-9 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full border border-white/20 bg-white/95 text-slate-800 shadow-lg backdrop-blur-md transition-all hover:scale-105 hover:border-orange-500 hover:bg-orange-500 hover:text-white"
              >
                <ChevronLeft className="size-4" />
              </button>
            )}

            <div className="overflow-x-auto lg:overflow-hidden">
              <div
                className="flex gap-4 transition-transform duration-300 ease-out"
                style={{
                  transform: `translateX(calc(-${safeStartIndex} * ((100% + 16px) / 4)))`,
                }}
              >
                {roadmaps.map((course, idx) => {
                  const gradient = CARD_GRADIENTS[idx % CARD_GRADIENTS.length];
                  const detailsHref = courseDetailsPath(course.slug);
                  const rating = Number(course.averageRating || 0);
                  const lessonCount = course.totalLessons || course.totalModules;
                  const isFree =
                    course.discountedPrice === 0 && course.basePrice === 0;
                  const hasDiscount = course.basePrice > course.discountedPrice;
                  const isLiked = likedIds.has(course.id);

                  return (
                    <div
                      key={course.id}
                      className="group flex min-h-[380px] w-[270px] shrink-0 flex-col justify-between overflow-hidden rounded-[16px] border border-white/80 bg-white p-3 shadow-[0_10px_28px_rgba(0,0,0,0.28)] transition-all duration-200 hover:-translate-y-1.5 hover:border-orange-400/80 hover:shadow-[0_18px_36px_rgba(0,0,0,0.45)] lg:w-[calc((100%-48px)/4)]"
                    >
                      <div>
                        {/* Thumbnail Preview + Heart Like Button */}
                        <div
                          className={`relative flex h-[142px] w-full items-center justify-center overflow-hidden rounded-[10px] bg-gradient-to-br ${gradient}`}
                        >
                          <Link
                            href={detailsHref}
                            className="flex size-full items-center justify-center"
                          >
                            <Image
                              src={
                                course.thumbnailUrl ||
                                FALLBACK_BANNERS[idx % FALLBACK_BANNERS.length]
                              }
                              alt={course.title}
                              fill
                              sizes="(max-width: 768px) 100vw, 270px"
                              className="object-cover object-center transition-transform duration-300 group-hover:scale-105"
                            />
                          </Link>
                          <button
                            type="button"
                            onClick={() => toggleLike(course.id)}
                            aria-pressed={isLiked}
                            aria-label={
                              isLiked
                                ? `Unlike ${course.title}`
                                : `Like ${course.title}`
                            }
                            className="absolute top-2.5 right-2.5 z-10 flex size-7 cursor-pointer items-center justify-center rounded-full bg-white/95 p-0 leading-none text-slate-600 shadow-xs transition-colors hover:bg-rose-50 hover:text-rose-500"
                          >
                            <Heart
                              className={`size-3.5 shrink-0 transition-colors ${
                                isLiked ? "fill-rose-500 text-rose-500" : ""
                              }`}
                            />
                          </button>
                        </div>

                        {/* Title */}
                        <Link href={detailsHref} className="block">
                          <h3 className="mt-3 line-clamp-2 text-[15px] leading-snug font-bold text-[#0D0F12] group-hover:text-[#3546CA]">
                            {course.title}
                          </h3>
                        </Link>

                        {/* Description */}
                        <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-slate-500">
                          {course.subtitle}
                        </p>

                        {/* Ratings, Stars & Hours Pills */}
                        <div className="mt-3 flex flex-wrap items-center gap-1.5 text-[11px] text-slate-600">
                          <span className="inline-flex items-center gap-1 rounded-full border border-amber-200/80 bg-amber-50 px-2 py-0.5 font-bold text-amber-800 tabular-nums">
                            <Star className="size-3 fill-amber-400 text-amber-400" />
                            {rating > 0 ? rating.toFixed(1) : "New"}
                          </span>
                          {course.totalRatings > 0 && (
                            <span className="rounded-full border border-slate-200 bg-white px-2 py-0.5 tabular-nums">
                              {course.totalRatings.toLocaleString("en-IN")} ratings
                            </span>
                          )}
                          {course.totalHours > 0 && (
                            <span className="rounded-full border border-slate-200 bg-white px-2 py-0.5 tabular-nums">
                              {course.totalHours} total hours
                            </span>
                          )}
                          {course.difficultyLevel && (
                            <span className="rounded-full border border-[#C7D2FE] bg-[#EEF2FF] px-2 py-0.5 font-semibold text-[#3546CA]">
                              {course.difficultyLevel}
                            </span>
                          )}
                          {lessonCount > 0 && (
                            <span className="rounded-full border border-slate-200 bg-white px-2 py-0.5 tabular-nums">
                              {lessonCount}{" "}
                              {lessonCount === 1 ? "lecture" : "lectures"}
                            </span>
                          )}
                        </div>
                      </div>

                      {/* Price + Full-Width CTA */}
                      <div className="mt-3.5 space-y-2.5 border-t border-slate-100 pt-2.5">
                        <div className="flex items-center justify-between gap-2">
                          {isFree ? (
                            <span className="text-sm font-extrabold text-emerald-700">
                              Free
                            </span>
                          ) : (
                            <div className="flex items-baseline gap-1.5">
                              <span className="text-sm font-extrabold tabular-nums text-[#0D0F12]">
                                ₹{course.discountedPrice.toLocaleString("en-IN")}
                              </span>
                              {hasDiscount && (
                                <span className="text-[11px] text-slate-400 line-through tabular-nums">
                                  ₹{course.basePrice.toLocaleString("en-IN")}
                                </span>
                              )}
                            </div>
                          )}
                          {course.totalLearners > 0 && (
                            <span className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-500 tabular-nums">
                              <Users className="size-3 text-slate-400" />
                              {course.totalLearners.toLocaleString("en-IN")}
                            </span>
                          )}
                        </div>

                        {enrolledCourseIds.has(course.id) ? (
                          <button
                            type="button"
                            disabled
                            className="flex h-10 w-full items-center justify-center gap-1.5 rounded-[10px] bg-emerald-600 text-sm font-semibold text-white shadow-xs cursor-default"
                          >
                            <Check className="size-4" />
                            <span>Enrolled</span>
                          </button>
                        ) : (
                          <Link
                            href={detailsHref}
                            className="flex h-10 w-full items-center justify-center rounded-[7px] bg-[#3546CA] text-sm font-semibold text-white shadow-xs transition-colors hover:bg-[#2836a5] cursor-pointer"
                          >
                            Start learning
                          </Link>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {canNext && (
              <button
                type="button"
                onClick={() => setStartIndex((i) => Math.min(maxStartIndex, i + 1))}
                aria-label="Next roadmap course"
                className="hidden lg:flex absolute -right-5 top-1/2 z-10 size-9 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full border border-white/20 bg-white/95 text-slate-800 shadow-lg backdrop-blur-md transition-all hover:scale-105 hover:border-orange-500 hover:bg-orange-500 hover:text-white"
              >
                <ChevronRight className="size-4" />
              </button>
            )}

            {maxStartIndex > 0 && (
              <div className="mt-6 hidden lg:flex items-center justify-center gap-1.5">
                {Array.from({ length: maxStartIndex + 1 }).map((_, dotIdx) => {
                  const isActive = dotIdx === safeStartIndex;
                  return (
                    <button
                      key={dotIdx}
                      type="button"
                      onClick={() => setStartIndex(dotIdx)}
                      aria-label={`Show roadmap courses starting at ${dotIdx + 1}`}
                      className={`h-1.5 rounded-full transition-all cursor-pointer ${
                        isActive
                          ? "w-6 bg-orange-400"
                          : "w-1.5 bg-white/30 hover:bg-white/60"
                      }`}
                    />
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
