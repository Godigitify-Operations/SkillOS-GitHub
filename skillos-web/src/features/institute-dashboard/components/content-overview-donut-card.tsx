"use client";

interface ContentCategoryItem {
  label: string;
  count: number;
  color: string;
}

export function ContentOverviewDonutCard({
  coursesCount,
  contestsCount,
  labsCount,
  assignmentsCount,
  problemsCount,
  skillTestsCount,
}: {
  coursesCount: number;
  contestsCount?: number;
  labsCount?: number;
  assignmentsCount?: number;
  problemsCount?: number;
  skillTestsCount?: number;
}) {
  const candidates: Array<{ label: string; count: number | undefined; color: string }> = [
    { label: "Courses", count: coursesCount, color: "#3546CA" },
    { label: "Contests", count: contestsCount, color: "#FBBF24" },
    { label: "Labs", count: labsCount, color: "#3B82F6" },
    { label: "Assignments", count: assignmentsCount, color: "#22C55E" },
    { label: "Problems", count: problemsCount, color: "#8B5CF6" },
    { label: "Skill Tests", count: skillTestsCount, color: "#F472B6" },
  ];

  const items: ContentCategoryItem[] = candidates
    .filter((item): item is ContentCategoryItem => item.count !== undefined);

  const total = items.reduce((sum, item) => sum + item.count, 0);
  const nonZeroCount = items.filter((item) => item.count > 0).length;
  const size = 152;
  const strokeWidth = 12;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const gapLength = nonZeroCount > 1 ? 18 : 0;

  let cumulativeFraction = 0;

  return (
    <section className="flex h-full flex-col justify-between rounded-2xl border border-[#EEEDF5] bg-white p-5 shadow-[0px_6px_24px_0px_rgba(76,29,149,0.06)]">
      <h3 className="text-[18px] font-bold tracking-[-0.01em] text-[#111027]">
        Content &amp; Activity Overview
      </h3>

      <div className="my-auto flex flex-col items-center gap-6 pt-4 sm:flex-row sm:items-center">
        <div
          style={{ width: size, height: size }}
          className="relative flex shrink-0 items-center justify-center"
        >
          <svg viewBox={`0 0 ${size} ${size}`} className="size-full -rotate-90">
            {total === 0 ? (
              <circle
                cx={size / 2}
                cy={size / 2}
                r={radius}
                fill="none"
                stroke="#EEEDF5"
                strokeWidth={strokeWidth}
              />
            ) : (
              items
                .filter((item) => item.count > 0)
                .map((item) => {
                  const fraction = item.count / total;
                  const segmentLength = Math.max(4, fraction * circumference - gapLength);
                  const dashOffset = -(cumulativeFraction * circumference + gapLength / 2);
                  cumulativeFraction += fraction;

                  return (
                    <circle
                      key={item.label}
                      cx={size / 2}
                      cy={size / 2}
                      r={radius}
                      fill="none"
                      stroke={item.color}
                      strokeWidth={strokeWidth}
                      strokeLinecap="round"
                      strokeDasharray={`${segmentLength} ${circumference}`}
                      strokeDashoffset={dashOffset}
                    />
                  );
                })
            )}
          </svg>

          <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
            <span className="text-2xl leading-none font-bold tracking-[-0.02em] text-[#111027]">
              {total}
            </span>
            <span className="mt-1 text-[11px] font-medium text-[#4B4A63]">Total Content</span>
          </div>
        </div>

        <ul className="flex w-full flex-1 flex-col gap-3">
          {items.map((item) => (
            <li key={item.label} className="flex items-center justify-between gap-3 text-sm">
              <div className="flex items-center gap-2.5">
                <span
                  className="size-2.5 shrink-0 rounded-full"
                  style={{ backgroundColor: item.color }}
                />
                <span className="text-[#111027]">{item.label}</span>
              </div>
              <span className="font-semibold tabular-nums text-[#111027]">{item.count}</span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
