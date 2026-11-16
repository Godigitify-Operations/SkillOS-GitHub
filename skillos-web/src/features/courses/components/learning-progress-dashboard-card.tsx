import Link from "next/link";
import { BookOpen, Award, Clock } from "lucide-react";
import { FluidArrowRight } from "@/utils/fluid_arrow";
import { STUDENT_DASHBOARD_PATH } from "@/lib/routes";

/**
 * LearningProgressDashboardCard matching Figma Node #338:6342:
 * Amber/yellow progress dashboard card with 3 metric cards:
 * 1. Semester Courses In Progress (3/6) + 50% Circular Ring
 * 2. Certificates Earned (2) + Medals (🥇, 🏆)
 * 3. Learning Time This Semester (32 hrs) + Monthly Mini Bar Chart (Jan-Jun)
 */
export function LearningProgressDashboardCard() {
  const months = [
    { label: "Jan", height: "h-3", color: "bg-emerald-400" },
    { label: "Feb", height: "h-5", color: "bg-emerald-500" },
    { label: "Mar", height: "h-4", color: "bg-emerald-500" },
    { label: "Apr", height: "h-7", color: "bg-emerald-600" },
    { label: "May", height: "h-3", color: "bg-emerald-400" },
    { label: "Jun", height: "h-6", color: "bg-emerald-600" },
  ];

  return (
    <div className="w-full rounded-[16px] border border-amber-300 bg-amber-400 p-5 shadow-[0px_4px_16px_rgba(249,183,32,0.18)]">
      {/* Header Row (#338:6343) */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-col">
          <h3 className="font-sans text-sm font-bold text-white sm:text-base">
            Your Learning Progress
          </h3>
          <p className="font-sans text-xs text-white/90">
            Track your university courses and skill development.
          </p>
        </div>

        <Link
          href={STUDENT_DASHBOARD_PATH}
          className="group inline-flex items-center gap-2 self-start rounded-full border border-white/80 bg-white px-5 py-2 text-xs font-bold text-course-blue-btn shadow-xs transition-all hover:bg-blue-50/60 hover:shadow-sm active:scale-[0.98] sm:self-auto cursor-pointer"
        >
          <span>View Learning Dashboard</span>
          <FluidArrowRight size={14} strokeWidth={2.5} className="size-3.5 shrink-0 transition-transform group-hover:translate-x-0.5" />
        </Link>
      </div>

      {/* Metrics Row (#338:6355) */}
      <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-3">
        {/* Metric 1: Semester Courses (#338:6356) */}
        <div className="flex items-center justify-between rounded-[12px] border border-slate-100 bg-white p-3.5 shadow-xs">
          <div className="flex items-center gap-3">
            <div className="flex size-10 shrink-0 items-center justify-center rounded-[12px] bg-blue-50 text-course-blue-btn">
              <BookOpen className="size-5" />
            </div>
            <div className="flex flex-col">
              <span className="font-sans text-sm font-extrabold text-slate-900">
                3 / 6
              </span>
              <span className="font-sans text-[10px] font-medium leading-tight text-slate-500">
                Semester Courses<br />In Progress
              </span>
            </div>
          </div>

          {/* Donut representation (#338:6367) */}
          <div className="relative flex size-[52px] shrink-0 items-center justify-center">
            <svg className="size-full -rotate-90" viewBox="0 0 36 36">
              <path
                className="text-slate-100"
                strokeWidth="3.5"
                stroke="currentColor"
                fill="none"
                d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
              />
              <path
                className="text-course-blue-btn"
                strokeDasharray="50, 100"
                strokeWidth="3.5"
                strokeLinecap="round"
                stroke="currentColor"
                fill="none"
                d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
              />
            </svg>
            <span className="absolute font-sans text-[10px] font-extrabold text-course-blue-btn">
              50%
            </span>
          </div>
        </div>

        {/* Metric 2: Certificates (#338:6370) */}
        <div className="flex items-center justify-between rounded-[12px] border border-slate-100 bg-white p-3.5 shadow-xs">
          <div className="flex items-center gap-3">
            <div className="flex size-10 shrink-0 items-center justify-center rounded-[12px] bg-indigo-50 text-indigo-600">
              <Award className="size-5" />
            </div>
            <div className="flex flex-col">
              <span className="font-sans text-sm font-extrabold text-slate-900">
                2
              </span>
              <span className="font-sans text-[10px] font-medium text-slate-500">
                Certificates Earned
              </span>
            </div>
          </div>

          {/* Medals icons (#338:6381) */}
          <div className="flex items-center -space-x-2">
            <div className="flex size-6 items-center justify-center rounded-full bg-amber-400 text-xs shadow-xs ring-2 ring-white">
              🥇
            </div>
            <div className="flex size-6 items-center justify-center rounded-full bg-amber-300 text-xs shadow-xs ring-2 ring-white">
              🏆
            </div>
          </div>
        </div>

        {/* Metric 3: Learning Time & Bars (#338:6389) */}
        <div className="flex items-center justify-between rounded-[12px] border border-slate-100 bg-white p-3.5 shadow-xs">
          <div className="flex items-center gap-3">
            <div className="flex size-10 shrink-0 items-center justify-center rounded-[12px] bg-purple-50 text-purple-600">
              <Clock className="size-5" />
            </div>
            <div className="flex flex-col">
              <span className="font-sans text-sm font-extrabold text-slate-900">
                32 hrs
              </span>
              <span className="font-sans text-[10px] font-medium leading-tight text-slate-500">
                Learning Time<br />This Semester
              </span>
            </div>
          </div>

          {/* Mini Bar Graph (#338:6400) */}
          <div className="flex items-end gap-1.5 pt-1">
            {months.map((m) => (
              <div key={m.label} className="flex flex-col items-center gap-1">
                <div className={`w-2 rounded-t-[3px] ${m.color} ${m.height}`} />
                <span className="font-sans text-[7px] text-slate-400">{m.label}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
