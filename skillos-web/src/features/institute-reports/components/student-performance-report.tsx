"use client";

import { useMemo, useState } from "react";
import { CircleAlert, CircleCheck, Download, FileText, LineChart, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  DataTable,
  DataTableColumnHeader,
  exportToCSV,
  type ColumnDef,
} from "@/components/ui/data-table";
import { InitialsAvatar } from "@/components/shared/initials-avatar";
import { ProgressBar } from "@/components/shared/progress-bar";
import { StatTile } from "@/components/shared/stat-tile";
import { DotPill, type StatusTone } from "@/components/shared/status-pill";
import type { ReportDefinition } from "../data/report-catalogue";
import { useStudentPerformanceReport } from "../data/queries";
import {
  PERFORMANCE_BANDS,
  averageByBatch,
  bandCounts,
  formatLastActive,
  summarise,
  type PerformanceBand,
  type StudentPerformanceRow,
} from "../data/student-performance-sample";
import { BatchScoreChart } from "./batch-score-chart";
import { PerformanceBandsCard } from "./performance-bands-card";
import { ReportHeader } from "./report-header";

const ALL = "all";

const BAND_TONE: Record<PerformanceBand, StatusTone> = {
  excellent: "positive",
  "on-track": "info",
  "needs-attention": "destructive",
};

const BAND_LABEL: Record<PerformanceBand, string> = Object.fromEntries(
  PERFORMANCE_BANDS.map((band) => [band.id, band.label]),
) as Record<PerformanceBand, string>;

const BAND_OPTIONS = [{ value: ALL, label: "All statuses" }, ...PERFORMANCE_BANDS.map((b) => ({ value: b.id, label: b.label }))];

const CSV_COLUMNS = ["name", "rollNo", "batch", "averageScore", "assignments", "labCompletion", "lastActive", "status"];
const CSV_LABELS: Record<string, string> = {
  name: "Student",
  rollNo: "Roll no.",
  batch: "Batch",
  averageScore: "Average score (%)",
  assignments: "Assignments submitted",
  labCompletion: "Lab completion (%)",
  lastActive: "Last active",
  status: "Status",
};

const columns: ColumnDef<StudentPerformanceRow>[] = [
  {
    accessorKey: "name",
    header: ({ column }) => <DataTableColumnHeader column={column} title="Student" />,
    cell: ({ row }) => (
      <div className="flex min-w-[200px] items-center gap-3">
        <InitialsAvatar name={row.original.name} className="size-[34px]" textClassName="bg-brand-soft text-xs text-brand" />
        <div className="min-w-0">
          <div className="truncate font-semibold text-slate-900">{row.original.name}</div>
          <div className="text-xs text-slate-500">{row.original.rollNo}</div>
        </div>
      </div>
    ),
  },
  {
    accessorKey: "batch",
    header: ({ column }) => <DataTableColumnHeader column={column} title="Batch" />,
  },
  {
    accessorKey: "averageScore",
    header: ({ column }) => <DataTableColumnHeader column={column} title="Average score" />,
    cell: ({ row }) => (
      <div className="flex min-w-[160px] items-center gap-2.5">
        <ProgressBar
          value={row.original.averageScore}
          label={`${row.original.name} average score`}
          color={row.original.band === "needs-attention" ? "#EF4444" : undefined}
        />
        <span className="w-10 font-bold text-slate-900 tabular-nums">{row.original.averageScore}%</span>
      </div>
    ),
  },
  {
    id: "assignments",
    accessorFn: (row) => row.assignmentsSubmitted,
    header: ({ column }) => <DataTableColumnHeader column={column} title="Assignments" />,
    cell: ({ row }) => (
      <span className="tabular-nums">
        {row.original.assignmentsSubmitted} / {row.original.assignmentsTotal}
      </span>
    ),
  },
  {
    accessorKey: "labCompletion",
    header: ({ column }) => <DataTableColumnHeader column={column} title="Labs" />,
    cell: ({ row }) => <span className="tabular-nums">{row.original.labCompletion}%</span>,
  },
  {
    accessorKey: "lastActiveDays",
    header: ({ column }) => <DataTableColumnHeader column={column} title="Last active" />,
    cell: ({ row }) => <span className="text-slate-600">{formatLastActive(row.original.lastActiveDays)}</span>,
  },
  {
    accessorKey: "band",
    header: ({ column }) => <DataTableColumnHeader column={column} title="Status" />,
    enableSorting: false,
    cell: ({ row }) => <DotPill tone={BAND_TONE[row.original.band]} label={BAND_LABEL[row.original.band]} />,
  },
];

export function StudentPerformanceReport({ report }: { report: ReportDefinition }) {
  const [batch, setBatch] = useState<string>(ALL);
  const [band, setBand] = useState<string>(ALL);
  const [search, setSearch] = useState("");

  const { data: allRows = [], isLoading } = useStudentPerformanceReport();

  const batchNames = useMemo(
    () => Array.from(new Set(allRows.map((r) => r.batch).filter(Boolean))).sort(),
    [allRows],
  );
  const batchOptions = useMemo(
    () => [{ value: ALL, label: "All batches" }, ...batchNames.map((name) => ({ value: name, label: name }))],
    [batchNames],
  );

  const query = search.trim().toLowerCase();
  const rows = useMemo(
    () =>
      allRows.filter(
        (row) =>
          (batch === ALL || row.batch === batch) &&
          (band === ALL || row.band === band) &&
          (!query || row.name.toLowerCase().includes(query) || row.rollNo.toLowerCase().includes(query)),
      ),
    [allRows, batch, band, query],
  );

  const summary = useMemo(() => summarise(rows), [rows]);
  const batchAverages = useMemo(() => averageByBatch(rows), [rows]);
  const bands = useMemo(() => bandCounts(rows), [rows]);

  const hasFilters = batch !== ALL || band !== ALL || query.length > 0;
  const resetFilters = () => {
    setBatch(ALL);
    setBand(ALL);
    setSearch("");
  };

  const exportCsv = () => {
    exportToCSV(
      rows.map((row) => ({
        name: row.name,
        rollNo: row.rollNo,
        batch: row.batch,
        averageScore: row.averageScore,
        assignments: `${row.assignmentsSubmitted}/${row.assignmentsTotal}`,
        labCompletion: row.labCompletion,
        lastActive: formatLastActive(row.lastActiveDays),
        status: BAND_LABEL[row.band],
      })),
      CSV_COLUMNS,
      "student-performance.csv",
      CSV_LABELS,
    );
  };

  return (
    <div className="flex flex-col gap-5 py-1">
      <ReportHeader
        report={report}
        meta={
          <span className="flex flex-wrap items-center gap-2">
            <DotPill tone="positive" label="Live data" />
            <span>
              {isLoading
                ? "Loading student metrics..."
                : `${allRows.length} student${allRows.length === 1 ? "" : "s"} across ${batchNames.length} batch${batchNames.length === 1 ? "" : "es"}`}
            </span>
          </span>
        }
        actions={
          <>
            <Button variant="outline" size="lg" className="h-11 rounded-xl px-4" onClick={exportCsv} disabled={rows.length === 0}>
              <Download aria-hidden="true" />
              Export CSV
            </Button>
            <Button size="lg" className="h-11 rounded-xl px-4" onClick={() => window.print()} disabled={rows.length === 0}>
              <FileText aria-hidden="true" />
              Print or save PDF
            </Button>
          </>
        }
      />

      <Card role="group" aria-label="Filters" className="flex-row flex-wrap items-end gap-3.5 rounded-2xl px-5 py-4 print:hidden">
        <div className="flex min-w-[160px] flex-1 flex-col gap-1.5">
          <Label htmlFor="sp-batch" className="text-xs font-semibold text-slate-600">
            Batch
          </Label>
          <Select value={batch} onValueChange={(value) => setBatch(value ?? ALL)}>
            <SelectTrigger id="sp-batch" size="lg" className="w-full">
              <SelectValue>{batchOptions.find((o) => o.value === batch)?.label}</SelectValue>
            </SelectTrigger>
            <SelectContent>
              {batchOptions.map((option) => (
                <SelectItem key={option.value} value={option.value}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="flex min-w-[160px] flex-1 flex-col gap-1.5">
          <Label htmlFor="sp-status" className="text-xs font-semibold text-slate-600">
            Status
          </Label>
          <Select value={band} onValueChange={(value) => setBand(value ?? ALL)}>
            <SelectTrigger id="sp-status" size="lg" className="w-full">
              <SelectValue>{BAND_OPTIONS.find((o) => o.value === band)?.label}</SelectValue>
            </SelectTrigger>
            <SelectContent>
              {BAND_OPTIONS.map((option) => (
                <SelectItem key={option.value} value={option.value}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="flex min-w-[220px] flex-[2] flex-col gap-1.5">
          <Label htmlFor="sp-search" className="text-xs font-semibold text-slate-600">
            Search
          </Label>
          <Input
            id="sp-search"
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Student name or roll no."
            className="h-11 rounded-xl"
          />
        </div>
        <Button variant="ghost" size="lg" className="h-11 rounded-xl text-brand" onClick={resetFilters} disabled={!hasFilters}>
          Reset
        </Button>
      </Card>

      <section aria-label="Summary" className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatTile icon={Users} tone="info" value={summary.students.toLocaleString()} label="Students in report" />
        <StatTile
          icon={LineChart}
          tone="neutral"
          value={summary.students ? `${summary.averageScore.toFixed(1)}%` : "—"}
          label="Average score"
        />
        <StatTile
          icon={CircleCheck}
          tone="positive"
          value={summary.students ? `${Math.round(summary.onTrackShare * 100)}%` : "—"}
          label="On track or better"
        />
        <StatTile icon={CircleAlert} tone="destructive" value={summary.needsAttention} label="Need attention" />
      </section>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <BatchScoreChart data={batchAverages} />
        <PerformanceBandsCard bands={bands} />
      </div>

      <DataTable
        columns={columns}
        data={rows}
        getRowId={(row) => row.id}
        header={
          <div className="px-1 pb-1">
            <h2 className="text-base font-bold text-slate-900">Student breakdown</h2>
            <p className="text-[12.5px] text-slate-500">Sorted by average score, highest first</p>
          </div>
        }
        showToolbar={false}
        showPagination
        pageSize={10}
        itemLabel="students"
        initialSorting={[{ id: "averageScore", desc: true }]}
        enableColumnPinning={false}
        emptyStateEntityName="students"
        emptyStateHeading="No students match these filters"
        emptyStateDescription="Change the batch, status or search to see more students."
        emptyStateActionLabel={hasFilters ? "Reset filters" : undefined}
        onEmptyStateAction={hasFilters ? resetFilters : undefined}
      />
    </div>
  );
}
