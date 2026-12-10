"use client";

import { TrendingUp } from "lucide-react";

export interface EnrollmentTrendPoint {
  month: string;
  value: number;
}

export function EnrollmentTrendCard({
  points = [],
}: {
  points?: EnrollmentTrendPoint[];
}) {
  if (points.length === 0) {
    return (
      <section className="flex h-full min-h-[220px] flex-col justify-between rounded-2xl border border-[#EEEDF5] bg-white p-5 shadow-[0px_6px_24px_0px_rgba(76,29,149,0.06)]">
        <div className="flex items-center justify-between gap-3">
          <h3 className="text-[18px] font-bold tracking-[-0.01em] text-[#111027]">
            Enrollment Trend
          </h3>
          <span className="rounded-full bg-[#F4F3FA] px-2.5 py-0.5 text-[11px] font-semibold text-[#6B7280]">
            Coming soon
          </span>
        </div>

        <div className="mt-4 flex flex-1 flex-col items-center justify-center rounded-xl border border-[#EEEDF5] bg-[#F9F9FC] px-6 py-8 text-center">
          <div className="mb-2.5 flex size-10 items-center justify-center rounded-full bg-[#EEF2FF] text-[#3546CA]">
            <TrendingUp className="size-4" />
          </div>
          <p className="text-sm font-semibold text-[#111027]">
            Monthly enrollment analytics aren&apos;t available yet
          </p>
          <p className="mt-1 max-w-xs text-xs text-[#6B7280]">
            Historical enrollment trends will appear here once monthly tracking is enabled.
          </p>
        </div>
      </section>
    );
  }

  const maxY = Math.max(10, ...points.map((p) => p.value));
  const tickStep = maxY >= 1000 ? 1000 : Math.max(1, Math.ceil(maxY / 6));
  const chartCeiling = maxY >= 1000 ? Math.ceil(maxY / 1000) * 1000 : tickStep * 6;
  const yTicks = Array.from({ length: 7 }, (_, idx) => {
    const val = Math.round(((6 - idx) / 6) * chartCeiling);
    return val >= 1000 ? `${(val / 1000).toFixed(val % 1000 === 0 ? 0 : 1)}K` : String(val);
  });
  const width = 460;
  const height = 148;
  const padX = 24;
  const padY = 16;
  const plotW = width - padX * 2;
  const plotH = height - padY * 2;

  const coords = points.map((pt, idx) => {
    const x = padX + (idx / Math.max(1, points.length - 1)) * plotW;
    const y = padY + plotH - (pt.value / chartCeiling) * plotH;
    return { x, y, ...pt };
  });

  const linePath = coords
    .map((c, idx) => {
      if (idx === 0) return `M ${c.x} ${c.y}`;
      const prev = coords[idx - 1];
      const cx1 = prev.x + (c.x - prev.x) * 0.45;
      const cx2 = prev.x + (c.x - prev.x) * 0.55;
      return `C ${cx1} ${prev.y}, ${cx2} ${c.y}, ${c.x} ${c.y}`;
    })
    .join(" ");

  const areaPath = `${linePath} L ${coords[coords.length - 1].x} ${height - padY} L ${coords[0].x} ${height - padY} Z`;

  return (
    <section className="flex h-full flex-col justify-between rounded-2xl border border-[#EEEDF5] bg-white p-5 shadow-[0px_6px_24px_0px_rgba(76,29,149,0.06)]">
      <div className="flex items-center justify-between gap-3">
        <h3 className="text-[18px] font-bold tracking-[-0.01em] text-[#111027]">
          Enrollment Trend
        </h3>
      </div>

      <div className="mt-4 flex items-stretch gap-3">
        <div className="flex flex-col justify-between py-1.5 text-right text-[11px] font-medium text-[#6B7280]">
          {yTicks.map((tick) => (
            <span key={tick}>{tick}</span>
          ))}
        </div>

        <div className="relative flex-1">
          <svg
            viewBox={`0 0 ${width} ${height}`}
            className="h-[164px] w-full overflow-visible"
            role="img"
            aria-label="Enrollment trend chart"
          >
            <defs>
              <linearGradient id="enrollmentAreaGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="rgba(53, 70, 202, 0.25)" />
                <stop offset="100%" stopColor="rgba(53, 70, 202, 0.02)" />
              </linearGradient>
            </defs>

            {Array.from({ length: 7 }).map((_, idx) => {
              const y = padY + (idx / 6) * plotH;
              return (
                <line
                  key={idx}
                  x1={padX}
                  y1={y}
                  x2={width - padX}
                  y2={y}
                  stroke="#E5E7EB"
                  strokeWidth={1}
                  strokeDasharray="3 3"
                />
              );
            })}

            <path d={areaPath} fill="url(#enrollmentAreaGrad)" />
            <path
              d={linePath}
              fill="none"
              stroke="#3546CA"
              strokeWidth={3}
              strokeLinecap="round"
              strokeLinejoin="round"
            />

            {coords.map((c) => (
              <circle
                key={c.month}
                cx={c.x}
                cy={c.y}
                r={4.5}
                fill="#FFFFFF"
                stroke="#3546CA"
                strokeWidth={2.5}
              />
            ))}
          </svg>

          <div className="mt-1 flex justify-between px-4 text-[11px] font-medium text-[#6B7280]">
            {coords.map((c) => (
              <span key={c.month}>{c.month}</span>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
