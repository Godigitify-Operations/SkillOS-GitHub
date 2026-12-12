"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { History, Search } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty";
import { Button } from "@/components/ui/button";
import { IconTile } from "@/components/shared/icon-tile";
import { PillTabs } from "@/components/shared/pill-tabs";
import { instituteReportPath } from "@/lib/routes";
import {
  REPORT_CATEGORIES,
  REPORTS,
  getReport,
  getReportCategory,
  type ReportCategoryId,
  type ReportDefinition,
} from "../data/report-catalogue";
import { useRecentReports } from "../hooks/use-recent-reports";
import { ReportCard } from "./report-card";

type CategoryFilter = "all" | ReportCategoryId;

function matches(report: ReportDefinition, query: string) {
  if (!query) return true;
  const category = getReportCategory(report.category);
  return [report.title, report.description, category.label].some((text) =>
    text.toLowerCase().includes(query),
  );
}

/** The Reports landing screen: every report the institute can open, grouped by category. */
export function ReportsHubPage() {
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState<CategoryFilter>("all");
  const { recentIds } = useRecentReports();

  const query = search.trim().toLowerCase();
  const searched = useMemo(() => REPORTS.filter((report) => matches(report, query)), [query]);

  const tabs = useMemo(
    () => [
      { value: "all" as const, label: "All reports", count: searched.length },
      ...REPORT_CATEGORIES.map((c) => ({
        value: c.id,
        label: c.label,
        count: searched.filter((report) => report.category === c.id).length,
      })),
    ],
    [searched],
  );

  const sections = REPORT_CATEGORIES.filter((c) => category === "all" || c.id === category)
    .map((c) => ({ category: c, reports: searched.filter((report) => report.category === c.id) }))
    .filter((section) => section.reports.length > 0);

  const recentReports = recentIds
    .map((id) => getReport(id))
    .filter((report): report is ReportDefinition => report !== undefined);

  const resetFilters = () => {
    setSearch("");
    setCategory("all");
  };

  return (
    <div className="flex flex-col gap-6 py-1">
      <section className="relative overflow-hidden rounded-3xl bg-brand-deep px-6 py-8 sm:px-10 sm:py-9">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-32 -right-20 size-[360px] rounded-full border-[48px] border-brand-light/20"
        />
        <div className="relative flex flex-wrap items-end justify-between gap-8">
          <div className="flex max-w-xl min-w-0 flex-1 basis-[420px] flex-col gap-3.5">
            <span className="text-xs font-bold tracking-[0.1em] text-brand-soft-50 uppercase">
              Reports &amp; analytics
            </span>
            <h1 className="text-[28px] leading-tight font-extrabold tracking-[-0.03em] text-white sm:text-[34px]">
              Every report for your institute, in one place
            </h1>
            <p className="text-[15px] leading-relaxed text-indigo-200">
              Track academic progress, assessments, engagement and seat usage across batches. Open a
              report to filter it, then export it as CSV or PDF.
            </p>
            <div role="search" className="relative mt-1.5">
              <label htmlFor="report-search" className="sr-only">
                Search reports
              </label>
              <Search
                aria-hidden="true"
                className="pointer-events-none absolute top-1/2 left-3.5 size-[18px] -translate-y-1/2 text-slate-500"
              />
              <Input
                id="report-search"
                type="search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search reports, e.g. contests, engagement"
                className="h-11 rounded-xl border-transparent bg-white pl-10 text-sm text-slate-900"
              />
            </div>
          </div>
          <dl className="flex flex-wrap gap-3">
            {[
              { value: REPORTS.length, label: "Reports" },
              { value: REPORT_CATEGORIES.length, label: "Categories" },
              { value: "CSV · PDF", label: "Export formats" },
            ].map((stat) => (
              <div
                key={stat.label}
                className="min-w-[120px] rounded-2xl border border-brand-soft-50/25 bg-white/[0.07] px-[18px] py-4"
              >
                <dt className="sr-only">{stat.label}</dt>
                <dd className="text-[26px] font-extrabold text-white">{stat.value}</dd>
                <dd aria-hidden="true" className="text-[12.5px] text-indigo-200">
                  {stat.label}
                </dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      <PillTabs tabs={tabs} value={category} onChange={setCategory} ariaLabel="Report categories" />

      <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-[minmax(0,1fr)_300px]">
        <div className="flex min-w-0 flex-col gap-7">
          {sections.length === 0 ? (
            <Card className="rounded-2xl">
              <Empty>
                <EmptyHeader>
                  <EmptyMedia variant="icon">
                    <Search />
                  </EmptyMedia>
                  <EmptyTitle>No reports match “{search.trim()}”</EmptyTitle>
                  <EmptyDescription>Try another word, or clear the search to see every report.</EmptyDescription>
                </EmptyHeader>
                <Button variant="outline" size="lg" onClick={resetFilters}>
                  Clear search
                </Button>
              </Empty>
            </Card>
          ) : (
            sections.map(({ category: c, reports }) => (
              <section key={c.id} aria-labelledby={`reports-${c.id}`} className="flex flex-col gap-3.5">
                <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-1">
                  <h2 id={`reports-${c.id}`} className="text-lg font-bold tracking-[-0.01em] text-slate-900">
                    {c.label}
                  </h2>
                  <span className="text-[13px] text-slate-600">{c.description}</span>
                </div>
                <div className="grid grid-cols-[repeat(auto-fill,minmax(240px,1fr))] gap-4">
                  {reports.map((report) => (
                    <ReportCard key={report.id} report={report} />
                  ))}
                </div>
              </section>
            ))
          )}
        </div>

        <aside aria-label="Recently viewed reports">
          <Card className="gap-1 rounded-2xl px-5 py-5">
            <h2 className="mb-2 text-base font-bold text-slate-900">Recently viewed</h2>
            {recentReports.length === 0 ? (
              <p className="flex items-start gap-2 text-[13.5px] leading-relaxed text-slate-600">
                <History className="mt-0.5 size-4 shrink-0 text-slate-400" aria-hidden="true" />
                Reports you open will appear here for quick access.
              </p>
            ) : (
              recentReports.map((report) => {
                const c = getReportCategory(report.category);
                return (
                  <Link
                    key={report.id}
                    href={instituteReportPath(report.id)}
                    className="-mx-2 flex min-h-11 items-center gap-3 rounded-xl px-2 py-1.5 transition-colors hover:bg-slate-50"
                  >
                    <IconTile icon={report.icon} tone={c.tone} />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-semibold text-slate-900">{report.title}</span>
                      <span className="block truncate text-xs text-slate-500">{c.label}</span>
                    </span>
                  </Link>
                );
              })
            )}
          </Card>
        </aside>
      </div>
    </div>
  );
}
