"use client";

import { Card } from "@/components/ui/card";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";

interface BatchScore {
  batch: string;
  students: number;
  average: number | null;
}

const Y_TICKS = [100, 75, 50, 25, 0];

/**
 * Average score per batch as a single-series column chart. One series, so one colour (brand blue)
 * and no legend; the value sits on each column and the full figure is in each column's tooltip,
 * which keyboard users reach by tabbing to the column.
 */
export function BatchScoreChart({ data }: { data: readonly BatchScore[] }) {
  const plotted = data.filter((d): d is BatchScore & { average: number } => d.average !== null);
  const summary = plotted.map((d) => `${d.batch} ${d.average.toFixed(1)}%`).join(", ");

  return (
    <Card className="gap-4 rounded-2xl px-6 py-5">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="text-base font-bold text-slate-900">Average score by batch</h2>
        <span className="text-[12.5px] text-slate-500">% of maximum marks</span>
      </div>

      {plotted.length === 0 ? (
        <p className="py-16 text-center text-sm text-slate-500">No students match the current filters.</p>
      ) : (
        <figure role="img" aria-label={`Average score by batch: ${summary}`} className="flex gap-3">
          <div
            aria-hidden="true"
            className="flex h-[200px] w-7 flex-col justify-between text-right text-[11px] text-slate-500 tabular-nums"
          >
            {Y_TICKS.map((tick) => (
              <span key={tick} className="leading-none">
                {tick}
              </span>
            ))}
          </div>
          <div className="flex min-w-0 flex-1 flex-col gap-2">
            <div className="relative h-[200px] border-b border-slate-300">
              <div aria-hidden="true" className="absolute inset-0 flex flex-col justify-between">
                {Y_TICKS.slice(0, -1).map((tick) => (
                  <span key={tick} className="border-t border-dashed border-slate-200" />
                ))}
                <span />
              </div>
              <div className="absolute inset-0 flex items-end justify-around gap-4 px-3">
                {plotted.map((d) => (
                  <div key={d.batch} className="flex h-full max-w-20 flex-1 flex-col items-center justify-end gap-1.5">
                    <span aria-hidden="true" className="text-xs font-bold text-slate-900 tabular-nums">
                      {d.average.toFixed(1)}
                    </span>
                    <Tooltip>
                      <TooltipTrigger
                        render={
                          <button
                            type="button"
                            aria-label={`${d.batch}: ${d.average.toFixed(1)}% average across ${d.students} students`}
                            className="w-full cursor-default rounded-t-[4px] bg-brand transition-colors outline-none hover:bg-brand-hover focus-visible:ring-3 focus-visible:ring-ring/50"
                            style={{ height: `${d.average}%` }}
                          />
                        }
                      />
                      <TooltipContent>
                        <span className="font-semibold">{d.batch}</span>
                        <span>
                          {d.average.toFixed(1)}% · {d.students} students
                        </span>
                      </TooltipContent>
                    </Tooltip>
                  </div>
                ))}
              </div>
            </div>
            <div aria-hidden="true" className="flex justify-around gap-4 px-3 text-center text-xs text-slate-600">
              {plotted.map((d) => (
                <span key={d.batch} className="max-w-20 flex-1 truncate">
                  {d.batch}
                </span>
              ))}
            </div>
          </div>
        </figure>
      )}
    </Card>
  );
}
