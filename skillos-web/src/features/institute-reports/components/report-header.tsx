import type { ReactNode } from "react";
import Link from "next/link";
import { Card } from "@/components/ui/card";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import { IconTile } from "@/components/shared/icon-tile";
import { INSTITUTE_REPORTS_PATH } from "@/lib/routes";
import { getReportCategory, type ReportDefinition } from "../data/report-catalogue";

interface ReportHeaderProps {
  report: ReportDefinition;
  /** A line under the description — row count, freshness, a sample-data notice. */
  meta?: ReactNode;
  /** Export and other report-level actions, right-aligned. */
  actions?: ReactNode;
}

/** The top of every report: where it sits in the library, what it is, and what you can do with it. */
export function ReportHeader({ report, meta, actions }: ReportHeaderProps) {
  const category = getReportCategory(report.category);

  return (
    <div className="flex flex-col gap-4">
      <Breadcrumb>
        <BreadcrumbList>
          <BreadcrumbItem>
            <BreadcrumbLink render={<Link href={INSTITUTE_REPORTS_PATH} />}>Reports</BreadcrumbLink>
          </BreadcrumbItem>
          <BreadcrumbSeparator />
          <BreadcrumbItem>{category.label}</BreadcrumbItem>
          <BreadcrumbSeparator />
          <BreadcrumbItem>
            <BreadcrumbPage>{report.title}</BreadcrumbPage>
          </BreadcrumbItem>
        </BreadcrumbList>
      </Breadcrumb>

      <Card className="flex-row flex-wrap items-center justify-between gap-5 rounded-2xl px-6 py-6">
        <div className="flex min-w-0 flex-1 basis-[420px] items-start gap-4">
          <IconTile icon={report.icon} tone={category.tone} size="md" className="size-[52px] rounded-[14px]" />
          <div className="flex min-w-0 flex-col gap-1.5">
            <h1 className="text-[26px] leading-tight font-extrabold tracking-[-0.02em] text-slate-900">
              {report.title}
            </h1>
            <p className="text-sm leading-relaxed text-slate-600">{report.description}</p>
            {meta && <div className="text-[12.5px] text-slate-500">{meta}</div>}
          </div>
        </div>
        {actions && <div className="flex flex-wrap gap-2.5 print:hidden">{actions}</div>}
      </Card>
    </div>
  );
}
