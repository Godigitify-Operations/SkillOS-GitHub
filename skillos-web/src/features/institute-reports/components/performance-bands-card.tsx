import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import type { PerformanceBand } from "../data/student-performance-sample";

/** A band is a state, so it wears the status colours — and always its name too, never colour alone. */
const BAND_COLOR: Record<PerformanceBand, string> = {
  excellent: "bg-status-success",
  "on-track": "bg-brand",
  "needs-attention": "bg-red-500",
};

interface BandCount {
  id: PerformanceBand;
  label: string;
  range: string;
  count: number;
}

/** How the filtered students split across the three performance bands. */
export function PerformanceBandsCard({ bands }: { bands: readonly BandCount[] }) {
  const total = bands.reduce((sum, band) => sum + band.count, 0);
  const share = (count: number) => (total === 0 ? 0 : Math.round((count / total) * 100));

  return (
    <Card className="gap-[18px] rounded-2xl px-6 py-5">
      <div className="flex items-baseline justify-between gap-2">
        <h2 className="text-base font-bold text-slate-900">Performance bands</h2>
        <span className="text-[12.5px] text-slate-500">
          {total} {total === 1 ? "student" : "students"}
        </span>
      </div>

      <div
        role="img"
        aria-label={bands.map((band) => `${band.label} ${band.count}`).join(", ")}
        className="flex h-3 gap-0.5 overflow-hidden rounded-full bg-slate-100"
      >
        {bands
          .filter((band) => band.count > 0)
          .map((band) => (
            <span key={band.id} className={BAND_COLOR[band.id]} style={{ width: `${(band.count / total) * 100}%` }} />
          ))}
      </div>

      <ul className="flex flex-col gap-3.5">
        {bands.map((band) => (
          <li key={band.id} className="flex items-center gap-3">
            <span aria-hidden="true" className={cn("size-2.5 shrink-0 rounded-[3px]", BAND_COLOR[band.id])} />
            <span className="min-w-0 flex-1 text-sm">
              <span className="font-semibold text-slate-900">{band.label}</span>{" "}
              <span className="text-[12.5px] text-slate-500">{band.range}</span>
            </span>
            <span className="text-sm font-bold text-slate-900 tabular-nums">{band.count}</span>
            <span className="w-11 text-right text-[13px] text-slate-600 tabular-nums">{share(band.count)}%</span>
          </li>
        ))}
      </ul>

      <p className="mt-auto border-t border-slate-100 pt-3.5 text-[12.5px] leading-relaxed text-slate-500">
        Bands are based on each student&apos;s average score, and update with the filters above.
      </p>
    </Card>
  );
}
