import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ReportViewerPage } from "@/features/institute-reports/components/report-viewer-page";
import { getReport } from "@/features/institute-reports/data/report-catalogue";

type Props = { params: Promise<{ reportId: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { reportId } = await params;
  const report = getReport(reportId);
  return report ? { title: `${report.title} report`, description: report.description } : { title: "Report not found" };
}

export default async function Page({ params }: Props) {
  const { reportId } = await params;
  if (!getReport(reportId)) notFound();
  return <ReportViewerPage reportId={reportId} />;
}
