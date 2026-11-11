"use client";

import { ChevronDown } from "lucide-react";
import type { PerformanceStats } from "../types/code-studio";

interface Props {
  stats: PerformanceStats;
}

/**
 * My Performance Card matching Figma Frame #452:1252:
 * - Left: 78% Overall Score circular donut ring with Completed/Pending/Graded legend
 * - Right: Smooth SVG Area/Line Chart with purple gradient, data points, Y-axis (40-100%), and X-axis (A1-A6)
 */
export function MyPerformanceCard({ stats }: Props) {
  const semester = "This Semester";

  // Donut Ring Geometry
  const radius = 46;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (stats.overallScore / 100) * circumference;

  // Chart Geometry & Mapping (Y: 40% -> 100%)
  const width = 360;
  const height = 150;
  const paddingX = 35;
  const paddingY = 20;

  const points = stats.trend.map((pt, idx) => {
    const x = paddingX + (idx / (stats.trend.length - 1)) * (width - 2 * paddingX);
    // map 40%..100% to height - paddingY .. paddingY
    const clampedScore = Math.max(40, Math.min(100, pt.score));
    const normalizedY = (clampedScore - 40) / 60;
    const y = height - paddingY - normalizedY * (height - 2 * paddingY);
    return { x, y, ...pt };
  });

  // Generate smooth cubic bezier SVG path
  const pathD = points.reduce((acc, pt, i, arr) => {
    if (i === 0) return `M ${pt.x} ${pt.y}`;
    const prev = arr[i - 1];
    const cp1x = prev.x + (pt.x - prev.x) / 2;
    const cp1y = prev.y;
    const cp2x = prev.x + (pt.x - prev.x) / 2;
    const cp2y = pt.y;
    return `${acc} C ${cp1x} ${cp1y}, ${cp2x} ${cp2y}, ${pt.x} ${pt.y}`;
  }, "");

  const areaD = `${pathD} L ${points[points.length - 1].x} ${height - paddingY} L ${points[0].x} ${height - paddingY} Z`;

  return (
    <div className="flex flex-col gap-5 rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs sm:p-6">
      {/* Header with Dropdown */}
      <div className="flex items-center justify-between">
        <h2 className="text-base font-bold tracking-tight text-[#0F172A] sm:text-lg">
          My Performance
        </h2>

        <div className="relative inline-block">
          <button
            type="button"
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 shadow-2xs transition-colors hover:bg-slate-50 cursor-pointer"
          >
            <span>{semester}</span>
            <ChevronDown className="size-3.5 text-slate-500" />
          </button>
        </div>
      </div>

      {/* Main Grid: Donut + Chart */}
      <div className="grid grid-cols-1 items-center gap-6 md:grid-cols-12">
        {/* Left: Donut + Legend */}
        <div className="flex items-center justify-center gap-6 md:col-span-5 md:justify-start">
          {/* Circular Donut Progress Ring */}
          <div className="relative flex size-28 shrink-0 items-center justify-center">
            <svg className="size-full -rotate-90" viewBox="0 0 110 110">
              {/* Background Track */}
              <circle
                cx="55"
                cy="55"
                r={radius}
                className="stroke-slate-100"
                strokeWidth="10"
                fill="transparent"
              />
              {/* Animated Progress Fill */}
              <circle
                cx="55"
                cy="55"
                r={radius}
                stroke="#10B981"
                strokeWidth="10"
                strokeDasharray={circumference}
                strokeDashoffset={strokeDashoffset}
                strokeLinecap="round"
                fill="transparent"
                className="transition-all duration-1000 ease-out"
              />
            </svg>
            <div className="absolute flex flex-col items-center justify-center text-center">
              <span className="text-xl font-extrabold tracking-tight text-[#0F172A]">
                {stats.overallScore}%
              </span>
              <span className="text-[10px] font-medium text-slate-500">
                Overall Score
              </span>
            </div>
          </div>

          {/* Counts Legend */}
          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between gap-3 text-xs">
              <div className="flex items-center gap-2">
                <span className="size-2.5 rounded-full bg-emerald-500" />
                <span className="text-slate-600">Completed</span>
              </div>
              <span className="font-bold text-[#0F172A]">{stats.completedCount}</span>
            </div>

            <div className="flex items-center justify-between gap-3 text-xs">
              <div className="flex items-center gap-2">
                <span className="size-2.5 rounded-full bg-blue-500" />
                <span className="text-slate-600">Pending</span>
              </div>
              <span className="font-bold text-[#0F172A]">{stats.pendingCount}</span>
            </div>

            <div className="flex items-center justify-between gap-3 text-xs">
              <div className="flex items-center gap-2">
                <span className="size-2.5 rounded-full bg-indigo-500" />
                <span className="text-slate-600">Graded</span>
              </div>
              <span className="font-bold text-[#0F172A]">{stats.gradedCount}</span>
            </div>
          </div>
        </div>

        {/* Right: Trend Chart */}
        <div className="relative flex flex-1 flex-col md:col-span-7">
          <div className="relative h-[160px] w-full">
            {/* Y-Axis Labels */}
            <div className="absolute inset-y-0 left-0 flex flex-col justify-between py-2 text-[10px] font-medium text-slate-400 pointer-events-none">
              <span>100%</span>
              <span>80%</span>
              <span>60%</span>
              <span>40%</span>
            </div>

            {/* SVG Area Chart */}
            <svg
              className="size-full pl-8"
              viewBox={`0 0 ${width} ${height}`}
              preserveAspectRatio="none"
            >
              <defs>
                <linearGradient id="performanceAreaGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#4F46E5" stopOpacity="0.25" />
                  <stop offset="100%" stopColor="#4F46E5" stopOpacity="0.0" />
                </linearGradient>
              </defs>

              {/* Grid Lines */}
              <line
                x1={paddingX}
                y1={paddingY}
                x2={width - paddingX}
                y2={paddingY}
                stroke="#F1F5F9"
                strokeWidth="1"
              />
              <line
                x1={paddingX}
                y1={paddingY + (height - 2 * paddingY) / 3}
                x2={width - paddingX}
                y2={paddingY + (height - 2 * paddingY) / 3}
                stroke="#F1F5F9"
                strokeWidth="1"
              />
              <line
                x1={paddingX}
                y1={paddingY + (2 * (height - 2 * paddingY)) / 3}
                x2={width - paddingX}
                y2={paddingY + (2 * (height - 2 * paddingY)) / 3}
                stroke="#F1F5F9"
                strokeWidth="1"
              />
              <line
                x1={paddingX}
                y1={height - paddingY}
                x2={width - paddingX}
                y2={height - paddingY}
                stroke="#F1F5F9"
                strokeWidth="1"
              />

              {/* Shaded Area */}
              <path d={areaD} fill="url(#performanceAreaGrad)" />

              {/* Curved Line */}
              <path d={pathD} fill="none" stroke="#4F46E5" strokeWidth="2.5" />

              {/* Data Points */}
              {points.map((pt, idx) => (
                <g key={idx}>
                  <circle
                    cx={pt.x}
                    cy={pt.y}
                    r="4"
                    fill="#4F46E5"
                    stroke="#FFFFFF"
                    strokeWidth="2"
                    className="transition-transform hover:scale-125"
                  />
                </g>
              ))}
            </svg>

            {/* X-Axis Labels */}
            <div className="flex justify-between pl-11 pr-2 pt-1 text-[11px] font-semibold text-slate-500">
              {stats.trend.map((pt) => (
                <span key={pt.label}>{pt.label}</span>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
