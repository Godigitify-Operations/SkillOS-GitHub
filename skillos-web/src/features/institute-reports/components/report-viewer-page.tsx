"use client";

import { useEffect } from "react";
import Link from "next/link";
import { ArrowLeft, Clock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty";
import { INSTITUTE_REPORTS_PATH } from "@/lib/routes";
import { getReport } from "../data/report-catalogue";
import { useRecentReports } from "../hooks/use-recent-reports";
import { ReportHeader } from "./report-header";
import { StudentPerformanceReport } from "./student-performance-report";

/**
 * The one screen every report opens into. A report with data renders its own body; one without
 * keeps the same header and says plainly that its data is not ready, rather than showing figures
 * nobody computed. `page.tsx` has already turned an unknown id into a 404.
 */
export function ReportViewerPage({ reportId }: { reportId: string }) {
  const report = getReport(reportId);
  const { remember } = useRecentReports();

  useEffect(() => {
    if (report) remember(report.id);
  }, [report, remember]);

  if (!report) return null;

  if (report.id === "student-performance") {
    return <StudentPerformanceReport report={report} />;
  }

  return (
    <div className="flex flex-col gap-5 py-1">
      <ReportHeader report={report} meta={report.cadence} />
      <Card className="rounded-2xl">
        <Empty className="py-14">
          <EmptyHeader>
            <EmptyMedia variant="icon" className="size-11 rounded-xl bg-brand-soft text-brand">
              <Clock className="size-5" />
            </EmptyMedia>
            <EmptyTitle className="text-base font-bold">This report isn’t available yet</EmptyTitle>
            <EmptyDescription>
              {report.title} will show here once its data is connected. Student Performance is ready to
              explore in the meantime.
            </EmptyDescription>
          </EmptyHeader>
          <Button variant="outline" size="lg" className="h-11 rounded-xl px-4" nativeButton={false} render={<Link href={INSTITUTE_REPORTS_PATH} />}>
            <ArrowLeft aria-hidden="true" />
            Back to all reports
          </Button>
        </Empty>
      </Card>
    </div>
  );
}
