"use client";

import { useMemo } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ArrowLeft,
  BookOpen,
  Building2,
  ExternalLink,
  GraduationCap,
  Layers,
  Users,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  DataTable,
  DataTableColumnHeader,
  type ColumnDef,
  type ColumnFilterConfig,
} from "@/components/ui/data-table";
import { Skeleton } from "@/components/ui/skeleton";
import { StatusPill } from "@/components/shared/status-pill";
import { useCohorts } from "@/features/cohorts/data/queries";
import { useInstituteCoursesTable } from "@/features/institute-courses/hooks/use-institute-courses";
import {
  ADMIN_BATCHES_PATH,
  ADMIN_COURSES_PATH,
  ADMIN_PROGRAMMES_PATH,
  INSTITUTE_COURSES_PATH,
  INSTITUTE_PROGRAMMES_PATH,
  instituteBatchDetailPath,
} from "@/lib/routes";
import type { InstituteCourseTableRowDto } from "@/services/institute-courses-api";
import type { BatchOptionDto } from "@/services/institute-students-api";
import { useProgrammeLookups, useProgrammesTable } from "../hooks/use-programmes";
import { getEducationLevelLabel, getProgrammeStatusMeta } from "../lib/programme-labels";

interface ProgrammeDetailPageProps {
  programmeId: string;
}

const DATA_TABLE_CLASS =
  "rounded-2xl border-border shadow-xs [&_th]:!px-3 [&_td]:!px-3 [&_td]:!py-3.5 [&_thead_tr:first-child_th]:!h-11 [&_thead_tr:first-child_th]:!text-[11px] [&_thead_tr:first-child_th]:!font-semibold [&_thead_tr:first-child_th]:!uppercase [&_thead_tr:first-child_th]:!tracking-wider [&_thead_tr:first-child_th]:!text-muted-foreground [&_thead_tr:nth-child(2)_th]:!bg-muted/25 [&_thead_tr:nth-child(2)_th]:!py-2 [&_thead_tr:nth-child(2)_input]:!h-8 [&_thead_tr:nth-child(2)_input]:!rounded-md [&_thead_tr:nth-child(2)_input]:!text-xs [&_thead_tr:nth-child(2)_button]:!h-8 [&_thead_tr:nth-child(2)_button]:!rounded-md [&_thead_tr:nth-child(2)_button]:!text-xs [&_thead_tr:nth-child(2)_[role=combobox]]:!h-8 [&_thead_tr:nth-child(2)_[role=combobox]]:!rounded-md [&_thead_tr:nth-child(2)_[role=combobox]]:!text-xs";

export function ProgrammeDetailPage({ programmeId }: ProgrammeDetailPageProps) {
  const pathname = usePathname();
  const isAdminRoute = pathname.startsWith(ADMIN_PROGRAMMES_PATH);
  const backPath = isAdminRoute ? ADMIN_PROGRAMMES_PATH : INSTITUTE_PROGRAMMES_PATH;
  const numericId = Number(programmeId);

  const { data: lookups } = useProgrammeLookups();
  const {
    data: programmesData,
    isLoading: programmesLoading,
    isError: programmesError,
    refetch: refetchProgrammes,
  } = useProgrammesTable({ page: 1, pageSize: 100 });

  const programme = useMemo(
    () => (programmesData?.items ?? []).find((p) => p.id === numericId) ?? null,
    [programmesData?.items, numericId],
  );

  const isSuperAdmin = Boolean(lookups?.isSuperAdmin || isAdminRoute);
  const coursesBasePath = isSuperAdmin ? ADMIN_COURSES_PATH : INSTITUTE_COURSES_PATH;

  const { data: coursesData, isLoading: coursesLoading } = useInstituteCoursesTable(
    {
      universityId: programme?.universityId,
      page: 1,
      pageSize: 100,
    },
    { enabled: Boolean(programme) },
  );

  const { data: cohortsData, isLoading: batchesLoading } = useCohorts(
    {
      page: 1,
      pageSize: 100,
    },
    { enabled: Boolean(programme) },
  );

  const courses = useMemo(() => coursesData?.items ?? [], [coursesData?.items]);
  const batches = useMemo<BatchOptionDto[]>(
    () =>
      (cohortsData?.items ?? [])
        .filter(
          (b) =>
            !programme ||
            ((!b.universityId || b.universityId === programme.universityId) &&
              (!b.programmeId || b.programmeId === programme.id)),
        )
        .map((c) => ({
          id: c.id,
          name: c.name,
          code: c.code,
          programmeId: c.programmeId ?? undefined,
          programmeName: c.programmeName ?? undefined,
          startYear: c.startYear ?? undefined,
          endYear: c.endYear ?? undefined,
          currentSemester: c.currentSemester ?? undefined,
          semesters: c.semesters ?? [],
          studentCount: c.enrolledCount ?? 0,
        })),
    [cohortsData?.items, programme],
  );

  const semesterCount = useMemo(() => {
    const unique = new Set(courses.map((c) => c.semester).filter((s) => s > 0));
    return unique.size;
  }, [courses]);

  const totalBatchStudents = useMemo(
    () => batches.reduce((sum, b) => sum + (b.studentCount ?? 0), 0),
    [batches],
  );

  const courseColumns = useMemo<ColumnDef<InstituteCourseTableRowDto>[]>(
    () => [
      {
        id: "title",
        accessorFn: (row) => `${row.title} ${row.courseCode}`,
        header: ({ column }) => <DataTableColumnHeader column={column} title="Course" />,
        enableColumnFilter: true,
        cell: ({ row }) => (
          <div className="min-w-0">
            <Link
              href={`${coursesBasePath}/${encodeURIComponent(row.original.slug)}`}
              className="font-semibold text-foreground hover:text-brand hover:underline"
            >
              {row.original.title}
            </Link>
            <p className="mt-0.5 font-mono text-xs text-muted-foreground">
              {row.original.courseCode}
            </p>
          </div>
        ),
      },
      {
        id: "departmentName",
        accessorFn: (row) => row.departmentName || "General",
        header: ({ column }) => <DataTableColumnHeader column={column} title="Department" />,
        enableColumnFilter: true,
        cell: ({ row }) => (
          <span className="text-sm text-muted-foreground">
            {row.original.departmentName || "General"}
          </span>
        ),
      },
      {
        id: "semester",
        accessorFn: (row) => String(row.semester),
        filterFn: "equalsString",
        header: ({ column }) => <DataTableColumnHeader column={column} title="Semester" />,
        enableColumnFilter: true,
        cell: ({ row }) =>
          row.original.semester > 0 ? (
            <Badge variant="secondary" className="font-medium">
              Semester {row.original.semester}
            </Badge>
          ) : (
            <span className="text-xs text-muted-foreground">Unassigned</span>
          ),
      },
      {
        id: "credits",
        accessorFn: (row) => row.credits ?? 0,
        header: ({ column }) => <DataTableColumnHeader column={column} title="Credits" />,
        enableColumnFilter: false,
        cell: ({ row }) => (
          <span className="text-sm tabular-nums text-foreground">
            {row.original.credits ?? "—"}
          </span>
        ),
      },
      {
        id: "totalModules",
        accessorFn: (row) => row.totalModules,
        header: ({ column }) => <DataTableColumnHeader column={column} title="Modules" />,
        enableColumnFilter: false,
        cell: ({ row }) => (
          <span className="inline-flex items-center gap-1 rounded-full bg-brand-soft/60 px-2.5 py-0.5 text-xs font-semibold text-brand tabular-nums">
            {row.original.totalModules}
          </span>
        ),
      },
      {
        id: "actions",
        header: () => <span className="sr-only">Open</span>,
        enableSorting: false,
        cell: ({ row }) => (
          <div className="flex justify-end">
            <Link
              href={`${coursesBasePath}/${encodeURIComponent(row.original.slug)}`}
              className="inline-flex items-center gap-1 text-xs font-semibold text-brand hover:underline"
            >
              Manage
              <ExternalLink className="size-3.5" />
            </Link>
          </div>
        ),
      },
    ],
    [coursesBasePath],
  );

  const courseColumnFilterConfig = useMemo<Record<string, ColumnFilterConfig>>(() => {
    const semesters = Array.from(new Set(courses.map((c) => c.semester)))
      .filter((s) => s > 0)
      .sort((a, b) => a - b);

    return {
      title: {
        type: "text",
        placeholder: "Filter course or code...",
      },
      departmentName: {
        type: "text",
        placeholder: "Filter department...",
      },
      semester: {
        type: "select",
        options: semesters.map((s) => ({ label: `Semester ${s}`, value: String(s) })),
        placeholder: "All Semesters",
      },
    };
  }, [courses]);

  const batchColumns = useMemo<ColumnDef<BatchOptionDto>[]>(
    () => [
      {
        id: "name",
        accessorKey: "name",
        header: ({ column }) => <DataTableColumnHeader column={column} title="Batch" />,
        enableColumnFilter: true,
        cell: ({ row }) => (
          <span className="font-semibold text-foreground">{row.original.name}</span>
        ),
      },
      {
        id: "code",
        accessorFn: (row) => row.code || "",
        header: ({ column }) => <DataTableColumnHeader column={column} title="Code" />,
        enableColumnFilter: true,
        cell: ({ row }) => (
          <span className="font-mono text-xs text-muted-foreground">
            {row.original.code || "—"}
          </span>
        ),
      },
      {
        id: "years",
        accessorFn: (row) =>
          row.startYear || row.endYear
            ? [row.startYear, row.endYear].filter(Boolean).join(" – ")
            : "",
        header: ({ column }) => <DataTableColumnHeader column={column} title="Academic Span" />,
        enableColumnFilter: true,
        cell: ({ row }) => {
          const span = [row.original.startYear, row.original.endYear].filter(Boolean).join(" – ");
          return <span className="text-sm text-muted-foreground">{span || "—"}</span>;
        },
      },
      {
        id: "semesters",
        accessorFn: (row) =>
          row.semesters && row.semesters.length > 0
            ? row.semesters.map((s) => `Sem ${s}`).join(", ")
            : row.currentSemester
              ? `Sem ${row.currentSemester}`
              : "",
        header: ({ column }) => <DataTableColumnHeader column={column} title="Semesters" />,
        enableColumnFilter: true,
        cell: ({ row }) => {
          const sems = row.original.semesters;
          if (sems && sems.length > 0) {
            return (
              <div className="flex flex-wrap gap-1">
                {sems.map((s) => (
                  <Badge key={s} variant="outline" className="text-[11px]">
                    Sem {s}
                  </Badge>
                ))}
              </div>
            );
          }
          return row.original.currentSemester ? (
            <Badge variant="outline" className="text-[11px]">
              Sem {row.original.currentSemester}
            </Badge>
          ) : (
            <span className="text-xs text-muted-foreground">—</span>
          );
        },
      },
      {
        id: "studentCount",
        accessorKey: "studentCount",
        header: ({ column }) => <DataTableColumnHeader column={column} title="Students" />,
        enableColumnFilter: false,
        cell: ({ row }) => (
          <Badge variant="secondary" className="tabular-nums">
            {row.original.studentCount} {row.original.studentCount === 1 ? "student" : "students"}
          </Badge>
        ),
      },
      {
        id: "actions",
        header: () => <span className="sr-only">Open</span>,
        enableSorting: false,
        cell: ({ row }) => {
          const batchId = row.original.id;
          if (!batchId) return null;
          const href = isAdminRoute
            ? `${ADMIN_BATCHES_PATH}/${encodeURIComponent(batchId)}`
            : instituteBatchDetailPath(batchId);
          return (
            <div className="flex justify-end">
              <Link
                href={href}
                className="inline-flex items-center gap-1 text-xs font-semibold text-brand hover:underline"
              >
                Open Batch
                <ExternalLink className="size-3.5" />
              </Link>
            </div>
          );
        },
      },
    ],
    [isAdminRoute],
  );

  const batchColumnFilterConfig = useMemo<Record<string, ColumnFilterConfig>>(
    () => ({
      name: { type: "text", placeholder: "Filter batch name..." },
      code: { type: "text", placeholder: "Filter code..." },
      years: { type: "text", placeholder: "Filter year..." },
      semesters: { type: "text", placeholder: "Filter semester..." },
    }),
    [],
  );

  if (programmesLoading) {
    return (
      <div className="flex flex-col gap-6 pt-2">
        <Skeleton className="h-5 w-36" />
        <Skeleton className="h-36 rounded-2xl" />
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {Array.from({ length: 4 }, (_, i) => (
            <Skeleton key={i} className="h-24 rounded-2xl" />
          ))}
        </div>
        <Skeleton className="h-80 rounded-2xl" />
      </div>
    );
  }

  if (programmesError || !programme) {
    return (
      <div className="flex flex-col gap-4 pt-2">
        <Link
          href={backPath}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground hover:text-brand"
        >
          <ArrowLeft className="size-3.5" />
          Back to Programmes
        </Link>
        <div className="rounded-2xl border border-border bg-card p-10 text-center">
          <p className="text-base font-semibold text-foreground">
            {programmesError ? "Failed to load programme" : "Programme not found"}
          </p>
          <p className="mt-1 text-sm text-muted-foreground">
            {programmesError
              ? "There was a problem loading the programme details."
              : "This programme may have been removed or is not accessible."}
          </p>
          {programmesError && (
            <Button variant="outline" size="sm" className="mt-4" onClick={() => void refetchProgrammes()}>
              Retry
            </Button>
          )}
        </div>
      </div>
    );
  }

  const statusMeta = getProgrammeStatusMeta(programme.status);

  return (
    <div className="flex flex-col gap-6 pt-2">
      <div>
        <Link
          href={backPath}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground transition-colors hover:text-brand"
        >
          <ArrowLeft className="size-3.5" />
          Back to Programmes
        </Link>
      </div>

      {/* Programme Header Card */}
      <section className="rounded-2xl border border-border bg-card p-6 shadow-xs">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex items-start gap-4">
            <div className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-brand/10 text-brand">
              <GraduationCap className="size-6" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2.5">
                <h1 className="text-2xl font-extrabold tracking-tight text-foreground sm:text-[28px]">
                  {programme.name}
                </h1>
                {programme.code && (
                  <span className="rounded-full border border-border bg-muted/50 px-2.5 py-0.5 font-mono text-xs font-semibold text-foreground">
                    {programme.code}
                  </span>
                )}
                <StatusPill tone={statusMeta.tone} label={statusMeta.label} />
              </div>

              <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                <span className="inline-flex items-center gap-1 font-medium text-foreground">
                  <Building2 className="size-3.5 text-brand" />
                  {programme.universityName}
                </span>
                <span>•</span>
                <Badge variant="secondary">
                  {getEducationLevelLabel(programme.educationLevel)}
                </Badge>
                {programme.durationYears !== null && programme.durationYears !== undefined && (
                  <Badge variant="outline">
                    {programme.durationYears} {programme.durationYears === 1 ? "yr" : "yrs"}
                  </Badge>
                )}
                {programme.fieldOfStudyName && (
                  <Badge variant="outline">{programme.fieldOfStudyName}</Badge>
                )}
              </div>
            </div>
          </div>

          <Link href={coursesBasePath}>
            <Button variant="outline" className="rounded-full px-4 text-xs font-semibold cursor-pointer">
              Open Courses Console
            </Button>
          </Link>
        </div>
      </section>

      {/* KPI Tiles */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="flex items-center gap-4 rounded-2xl border border-border bg-card p-5 shadow-xs">
          <div className="flex size-12 shrink-0 items-center justify-center rounded-full bg-brand text-white">
            <BookOpen className="size-5" />
          </div>
          <div>
            <p className="text-2xl leading-none font-extrabold tabular-nums text-foreground">
              {coursesLoading ? "—" : courses.length.toLocaleString()}
            </p>
            <p className="mt-1 text-sm font-medium text-muted-foreground">Courses</p>
          </div>
        </div>

        <div className="flex items-center gap-4 rounded-2xl border border-border bg-card p-5 shadow-xs">
          <div className="flex size-12 shrink-0 items-center justify-center rounded-full bg-violet-600 text-white">
            <Layers className="size-5" />
          </div>
          <div>
            <p className="text-2xl leading-none font-extrabold tabular-nums text-foreground">
              {coursesLoading ? "—" : semesterCount.toLocaleString()}
            </p>
            <p className="mt-1 text-sm font-medium text-muted-foreground">Active Semesters</p>
          </div>
        </div>

        <div className="flex items-center gap-4 rounded-2xl border border-border bg-card p-5 shadow-xs">
          <div className="flex size-12 shrink-0 items-center justify-center rounded-full bg-amber-500 text-white">
            <GraduationCap className="size-5" />
          </div>
          <div>
            <p className="text-2xl leading-none font-extrabold tabular-nums text-foreground">
              {batchesLoading ? "—" : batches.length.toLocaleString()}
            </p>
            <p className="mt-1 text-sm font-medium text-muted-foreground">Batches</p>
          </div>
        </div>

        <div className="flex items-center gap-4 rounded-2xl border border-border bg-card p-5 shadow-xs">
          <div className="flex size-12 shrink-0 items-center justify-center rounded-full bg-emerald-500 text-white">
            <Users className="size-5" />
          </div>
          <div>
            <p className="text-2xl leading-none font-extrabold tabular-nums text-foreground">
              {batchesLoading ? "—" : totalBatchStudents.toLocaleString()}
            </p>
            <p className="mt-1 text-sm font-medium text-muted-foreground">Students in Batches</p>
          </div>
        </div>
      </div>

      {/* Courses & Semesters DataTable */}
      <DataTable
        columns={courseColumns}
        data={courses}
        isLoading={coursesLoading}
        header={
          <div className="flex items-center gap-2.5">
            <div className="flex size-8 items-center justify-center rounded-lg bg-brand/10 text-brand">
              <BookOpen className="size-4" />
            </div>
            <h2 className="text-base font-bold text-foreground">
              Courses &amp; Semesters
            </h2>
            <span className="rounded-full bg-brand-soft px-2.5 py-0.5 text-xs font-semibold text-brand tabular-nums">
              {courses.length}
            </span>
          </div>
        }
        searchPlaceholder="Search course title, code, or department..."
        enableColumnFilters={true}
        initialShowColumnFilters={true}
        columnFilterConfig={courseColumnFilterConfig}
        showToolbar={true}
        showToolbarSearch={true}
        showPagination={true}
        pageSize={10}
        pageSizeOptions={[10, 20, 50]}
        showPageSizeSelect={true}
        enableDensity={true}
        defaultDensity="comfortable"
        enableExport={true}
        exportFilename={`${programme.code || "programme"}-courses.csv`}
        className={DATA_TABLE_CLASS}
        headerClassName="bg-brand-tint/75 dark:bg-muted/40 [&_th]:!bg-transparent"
        emptyStateEntityName="courses"
        emptyStateHeading="No courses linked"
        emptyStateDescription="No courses are currently linked to this programme."
      />

      {/* Batches DataTable */}
      <DataTable
        columns={batchColumns}
        data={batches}
        isLoading={batchesLoading}
        header={
          <div className="flex items-center gap-2.5">
            <div className="flex size-8 items-center justify-center rounded-lg bg-brand/10 text-brand">
              <Users className="size-4" />
            </div>
            <h2 className="text-base font-bold text-foreground">Batches</h2>
            <span className="rounded-full bg-brand-soft px-2.5 py-0.5 text-xs font-semibold text-brand tabular-nums">
              {batches.length}
            </span>
          </div>
        }
        searchPlaceholder="Search batch name, code, or year..."
        enableColumnFilters={true}
        initialShowColumnFilters={true}
        columnFilterConfig={batchColumnFilterConfig}
        showToolbar={true}
        showToolbarSearch={true}
        showPagination={true}
        pageSize={10}
        pageSizeOptions={[10, 20, 50]}
        showPageSizeSelect={true}
        enableDensity={true}
        defaultDensity="comfortable"
        enableExport={true}
        exportFilename={`${programme.code || "programme"}-batches.csv`}
        className={DATA_TABLE_CLASS}
        headerClassName="bg-brand-tint/75 dark:bg-muted/40 [&_th]:!bg-transparent"
        emptyStateEntityName="batches"
        emptyStateHeading="No batches configured"
        emptyStateDescription="No student batches are configured for this programme yet."
      />
    </div>
  );
}
