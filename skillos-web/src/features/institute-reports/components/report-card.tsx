import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Card } from "@/components/ui/card";
import { IconTile } from "@/components/shared/icon-tile";
import { DotPill } from "@/components/shared/status-pill";
import { instituteReportPath } from "@/lib/routes";
import { getReportCategory, type ReportDefinition } from "../data/report-catalogue";

/** One report in the hub's library: what it shows, how fresh it is, and a way in. */
export function ReportCard({ report }: { report: ReportDefinition }) {
  const category = getReportCategory(report.category);

  return (
    <Link
      href={instituteReportPath(report.id)}
      className="group block h-full rounded-2xl outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
    >
      <Card className="h-full gap-3.5 rounded-2xl px-5 py-5 transition-[box-shadow,transform] group-hover:-translate-y-0.5 group-hover:shadow-md group-hover:ring-brand-soft-50">
        <div className="flex items-center justify-between gap-2">
          <IconTile icon={report.icon} tone={category.tone} size="md" />
          {report.badge && <DotPill tone={report.badge.tone} label={report.badge.label} dot={false} />}
        </div>
        <div>
          <h3 className="text-base font-bold text-slate-900">{report.title}</h3>
          <p className="mt-1.5 text-[13.5px] leading-relaxed text-slate-600">{report.description}</p>
        </div>
        <div className="mt-auto flex items-center justify-between gap-2 border-t border-slate-100 pt-3">
          <span className="text-xs text-slate-500">{report.cadence}</span>
          <span className="inline-flex shrink-0 items-center gap-1 text-[13px] font-semibold whitespace-nowrap text-brand">
            Open report
            <ArrowRight className="size-3.5 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
          </span>
        </div>
      </Card>
    </Link>
  );
}
