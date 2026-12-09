"use client";

import { useState } from "react";
import { ChevronDown } from "lucide-react";

type PeriodKey = "semester" | "sixMonths" | "year";

const PERIOD_OPTIONS: { key: PeriodKey; label: string; points: { month: string; value: number }[] }[] = [
  {
    key: "semester",
    label: "This Semester",
    points: [
      { month: "Jan", value: 1800 },
      { month: "Feb", value: 2450 },
      { month: "Mar", value: 3100 },
      { month: "Apr", value: 3900 },
      { month: "May", value: 4850 },
      { month: "Jun", value: 5842 },
    ],
  },
  {
    key: "sixMonths",
    label: "Last 6 Months",
    points: [
      { month: "Jul", value: 1200 },
      { month: "Aug", value: 1950 },
      { month: "Sep", value: 2700 },
      { month: "Oct", value: 3600 },
      { month: "Nov", value: 4400 },
      { month: "Dec", value: 5120 },
    ],
  },
  {
    key: "year",
    label: "This Year",
    points: [
      { month: "Jan", value: 900 },
      { month: "Mar", value: 2100 },
      { month: "May", value: 3250 },
      { month: "Jul", value: 4100 },
      { month: "Sep", value: 5100 },
      { month: "Nov", value: 5842 },
    ],
  },
];

export function EnrollmentTrendCard({ totalStudents }: { totalStudents?: number }) {
  const [period, setPeriod] = useState<PeriodKey>("semester");
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);

  const activePeriod = PERIOD_OPTIONS.find((p) => p.key === period) ?? PERIOD_OPTIONS[0];
  const basePeak = activePeriod.points[activePeriod.points.length - 1]?.value || 1;
  const targetPeak = totalStudents && totalStudents > 0 ? totalStudents : basePeak;
  const points = activePeriod.points.map((pt) => ({
    ...pt,
    value: Math.max(0, Math.round((pt.value / basePeak) * targetPeak)),
  }));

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
  const activeIdx = hoveredIndex ?? coords.length - 1;
  const activePoint = coords[activeIdx];

  return (
    <section className="flex h-full flex-col justify-between rounded-2xl border border-[#EEEDF5] bg-white p-5 shadow-[0px_6px_24px_0px_rgba(76,29,149,0.06)]">
      <div className="flex items-center justify-between gap-3">
        <h3 className="text-[18px] font-bold tracking-[-0.01em] text-[#111027]">
          Enrollment Trend
        </h3>

        <div className="relative">
          <select
            aria-label="Select enrollment period"
            value={period}
            onChange={(e) => setPeriod(e.target.value as PeriodKey)}
            className="h-8 appearance-none rounded-[10px] border border-[#EEEDF5] bg-white pr-8 pl-3 text-xs font-medium text-[#111027] transition-colors hover:border-[#3546CA]/40 focus:border-[#3546CA] focus:outline-none cursor-pointer"
          >
            {PERIOD_OPTIONS.map((opt) => (
              <option key={opt.key} value={opt.key}>
                {opt.label}
              </option>
            ))}
          </select>
          <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 size-3.5 -translate-y-1/2 text-[#4B4A63]" />
        </div>
      </div>

      <div className="mt-4 flex items-stretch gap-3">
        <div className="flex flex-col justify-between py-1.5 text-right text-[11px] font-medium text-[#6B7280]">
          {yTicks.map((tick) => (
            <span key={tick}>{tick}</span>
          ))}
        </div>

        <div className="min-w-0 flex-1">
          <div className="relative">
            <svg
              viewBox={`0 0 ${width} ${height}`}
              style={{ height: 158 }}
              className="w-full overflow-visible"
            >
              <defs>
                <linearGradient id="enrollmentAreaGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#3546CA" stopOpacity="0.32" />
                  <stop offset="100%" stopColor="#3546CA" stopOpacity="0.03" />
                </linearGradient>
              </defs>

              {[0.2, 0.4, 0.6, 0.8].map((ratio) => {
                const y = padY + plotH * ratio;
                return (
                  <line
                    key={ratio}
                    x1={padX}
                    y1={y}
                    x2={width - padX}
                    y2={y}
                    stroke="#EEEDF5"
                    strokeDasharray="4 4"
                    strokeWidth="1"
                  />
                );
              })}

              <path d={areaPath} fill="url(#enrollmentAreaGrad)" />
              <path d={linePath} fill="none" stroke="#3546CA" strokeWidth="2.75" strokeLinecap="round" />

              {coords.map((pt, idx) => {
                const isActive = idx === activeIdx;
                return (
                  <g
                    key={pt.month}
                    onMouseEnter={() => setHoveredIndex(idx)}
                    onMouseLeave={() => setHoveredIndex(null)}
                    className="cursor-pointer"
                  >
                    <circle cx={pt.x} cy={pt.y} r="14" fill="transparent" />
                    <circle
                      cx={pt.x}
                      cy={pt.y}
                      r={isActive ? 5.5 : 4}
                      fill={isActive ? "#3546CA" : "#FFFFFF"}
                      stroke="#3546CA"
                      strokeWidth="2.5"
                    />
                  </g>
                );
              })}

              {activePoint && (
                <g transform={`translate(${Math.min(width - 68, Math.max(4, activePoint.x - 32))}, ${Math.max(0, activePoint.y - 34)})`}>
                  <rect width="64" height="24" rx="6" fill="#3546CA" />
                  <polygon points="27,24 37,24 32,29" fill="#3546CA" />
                  <text
                    x="32"
                    y="15.5"
                    textAnchor="middle"
                    fill="#FFFFFF"
                    fontSize="12"
                    fontWeight="700"
                  >
                    {activePoint.value.toLocaleString()}
                  </text>
                </g>
              )}
            </svg>
          </div>

          <div className="mt-1 flex items-center justify-between px-4 text-xs font-medium text-[#6B7280]">
            {coords.map((pt) => (
              <span key={pt.month}>{pt.month}</span>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
