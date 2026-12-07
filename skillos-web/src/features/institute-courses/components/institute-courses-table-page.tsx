"use client";

import { useCallback, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Eye,
  Filter,
  Layers,
  Pencil,
  Plus,
  RotateCcw,
  Search,
} from "lucide-react";
import type { Column, ColumnDef, OnChangeFn, SortingState } from "@tanstack/react-table";
import { DataTable, DataTableColumnHeader } from "@/components/ui/data-table";
import { PaginationBar } from "@/components/shared/pagination-bar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { InstituteCourseTableRowDto } from "@/services/institute-courses-api";
import { ADMIN_COURSES_PATH } from "@/lib/routes";
import { cn } from "@/lib/utils";
import { useDebouncedValue } from "@/lib/use-debounced-value";
import { useCoursesBasePath } from "../hooks/use-courses-base-path";
import { useInstituteCoursesTable, useInstituteDepartments } from "../hooks/use-institute-courses";

const SEMESTERS = [1, 2, 3, 4, 5, 6, 7, 8];
const PAGE_SIZE_OPTIONS = [10, 20, 50] as const;
const DEFAULT_PAGE_SIZE = 20;
const SEARCH_DEBOUNCE_MS = 300;
/** Below this the search is not sent — one or two letters match nearly every course. */
const MIN_SEARCH_LENGTH = 2;

export function InstituteCoursesTablePage() {
  const router = useRouter();
  const coursesBasePath = useCoursesBasePath();
  const isAdminView = coursesBasePath === ADMIN_COURSES_PATH;
  const hrefForPage = useCallback(
    (p: number) => `${coursesBasePath}?page=${p}`,
    [coursesBasePath],
  );

  const [search, setSearch] = useState("");
  const [courseType, setCourseType] = useState<"all" | "skillos" | "university">("all");
  const [departmentId, setDepartmentId] = useState<string>("all");
  const [semester, setSemester] = useState<string>("all");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState<number>(DEFAULT_PAGE_SIZE);
  const [sorting, setSorting] = useState<SortingState>([]);

  const debouncedSearch = useDebouncedValue(search.trim(), SEARCH_DEBOUNCE_MS);
  const effectiveSearch = debouncedSearch.length >= MIN_SEARCH_LENGTH ? debouncedSearch : undefined;
  const activeSort = sorting[0];

  // Paging and sorting are server-side: the API orders across the full catalogue before slicing the page.
  const queryParams = useMemo(() => ({
    search: effectiveSearch,
    fieldOfStudyId: courseType !== "skillos" && departmentId !== "all" ? Number(departmentId) : undefined,
    semester: courseType !== "skillos" && semester !== "all" ? Number(semester) : undefined,
    courseType: isAdminView
      ? (courseType !== "all" ? courseType : undefined)
      : "university",
    sortBy: activeSort?.id,
    sortDirection: activeSort ? (activeSort.desc ? ("desc" as const) : ("asc" as const)) : undefined,
    page,
    pageSize,
  }), [effectiveSearch, departmentId, semester, isAdminView, courseType, activeSort, page, pageSize]);

  const { data, isLoading, isError, isFetching, error } = useInstituteCoursesTable(queryParams);
  const { data: departments = [] } = useInstituteDepartments();

  // A filter change starts again from page 1 — page 4 of the old result may not exist in the new one.
  const changeSearch = (value: string) => { setSearch(value); setPage(1); };
  const changeCourseType = (value: "all" | "skillos" | "university") => {
    setCourseType(value);
    if (value === "skillos") {
      setDepartmentId("all");
      setSemester("all");
    }
    setPage(1);
  };
  const changeDepartment = (value: string) => { setDepartmentId(value); setPage(1); };
  const changeSemester = (value: string) => { setSemester(value); setPage(1); };
  const changePageSize = (value: number) => { setPageSize(value); setPage(1); };
  const handleSortingChange: OnChangeFn<SortingState> = (updater) => {
    const next = typeof updater === "function" ? updater(sorting) : updater;
    setSorting(next);
    setPage(1);
  };

  const resetFilters = () => {
    setSearch("");
    setCourseType("all");
    setDepartmentId("all");
    setSemester("all");
    setPage(1);
  };

  const hasActiveFilters = search || (isAdminView && courseType !== "all") || departmentId !== "all" || semester !== "all";

  const departmentLabel = useMemo(() => {
    if (!departmentId || departmentId === "all") return "Select Department";
    const found = departments.find((d) => String(d.id) === departmentId);
    return found ? found.name : "Select Department";
  }, [departmentId, departments]);

  const semesterLabel = useMemo(() => {
    if (!semester || semester === "all") return "Select Semester";
    return `Semester ${semester}`;
  }, [semester]);

  const columns: ColumnDef<InstituteCourseTableRowDto>[] = useMemo(
    () => [
      {
        accessorKey: "courseCode",
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Code" />
        ),
        cell: ({ row }) => (
          <span className="font-mono text-xs font-semibold px-2 py-0.5 rounded bg-brand/5 text-brand border border-brand/20">
            {row.original.courseCode || "N/A"}
          </span>
        ),
      },
      {
        accessorKey: "title",
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Course Name" />
        ),
        cell: ({ row }) => {
          const course = row.original;
          return (
            <div className="flex flex-col gap-0.5 py-1">
              <span className="text-sm font-semibold text-foreground hover:text-brand transition-colors">
                {course.title}
              </span>
              <span className="text-xs text-muted-foreground">
                {course.departmentName || "General Department"}
              </span>
            </div>
          );
        },
      },
      ...(isAdminView
        ? [
            {
              id: "source",
              accessorFn: (row: InstituteCourseTableRowDto) =>
                row.isSkillOsCourse || row.semester === 0
                  ? "SkillOS"
                  : row.universityName || "University",
              header: ({ column }: { column: Column<InstituteCourseTableRowDto> }) => (
                <DataTableColumnHeader column={column} title="Source" />
              ),
              cell: ({ row }: { row: { original: InstituteCourseTableRowDto } }) => {
                const isSkillOs = row.original.isSkillOsCourse || row.original.semester === 0;
                return isSkillOs ? (
                  <Badge
                    variant="outline"
                    className="text-xs font-semibold border-indigo-200 bg-indigo-50 text-indigo-700 dark:border-indigo-800 dark:bg-indigo-950/40 dark:text-indigo-300"
                  >
                    SkillOS
                  </Badge>
                ) : (
                  <div className="flex flex-col gap-0.5">
                    <Badge
                      variant="outline"
                      className="w-fit text-xs font-semibold border-sky-200 bg-sky-50 text-sky-700 dark:border-sky-800 dark:bg-sky-950/40 dark:text-sky-300"
                    >
                      {row.original.universityName || "University"}
                    </Badge>
                  </div>
                );
              },
            } satisfies ColumnDef<InstituteCourseTableRowDto>,
          ]
        : [
            {
              accessorKey: "semester",
              header: ({ column }: { column: Column<InstituteCourseTableRowDto> }) => (
                <DataTableColumnHeader column={column} title="Semester" />
              ),
              cell: ({ row }: { row: { original: InstituteCourseTableRowDto } }) =>
                row.original.semester > 0 ? (
                  <Badge
                    variant="outline"
                    className="text-xs font-semibold border-sky-200 bg-sky-50 text-sky-700 dark:border-sky-800 dark:bg-sky-950/40 dark:text-sky-300"
                  >
                    Sem {row.original.semester}
                  </Badge>
                ) : (
                  <Badge
                    variant="outline"
                    className="text-xs font-semibold border-indigo-200 bg-indigo-50 text-indigo-700 dark:border-indigo-800 dark:bg-indigo-950/40 dark:text-indigo-300"
                  >
                    SkillOS
                  </Badge>
                ),
            } satisfies ColumnDef<InstituteCourseTableRowDto>,
          ]),
      {
        id: "curriculum",
        header: "Curriculum & Labs",
        enableSorting: false,
        enableColumnFilter: false,
        cell: ({ row }) => {
          const c = row.original;
          return (
            <div className="flex items-center gap-2 text-xs text-muted-foreground">
              <span className="inline-flex items-center gap-1 font-medium text-foreground">
                <Layers className="size-3.5 text-brand" />
                {c.totalModules} {c.totalModules === 1 ? "Module" : "Modules"}
              </span>
              <span>•</span>
              <span className="inline-flex items-center gap-1 font-medium text-brand">
                {c.totalLabs} {c.totalLabs === 1 ? "Lab" : "Labs"}
              </span>
            </div>
          );
        },
      },
      {
        id: "content",
        header: "Assignments & Docs",
        enableSorting: false,
        enableColumnFilter: false,
        cell: ({ row }) => {
          const c = row.original;
          return (
            <div className="text-xs text-muted-foreground">
              <span>{c.totalAssignments} Assignments</span>
              <span className="mx-1">•</span>
              <span>{c.totalResources} Resources</span>
            </div>
          );
        },
      },
      {
        accessorKey: "isActive",
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Status" />
        ),
        cell: ({ row }) => {
          const active = row.original.isActive;
          return (
            <span
              className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium border ${active
                ? "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800"
                : "bg-muted text-muted-foreground border-border"
                }`}
            >
              <span
                className={`size-1.5 rounded-full ${active ? "bg-emerald-500" : "bg-slate-400"}`}
              />
              {active ? "Active" : "Inactive"}
            </span>
          );
        },
      },
      {
        id: "actions",
        header: "Actions",
        enableSorting: false,
        enableHiding: false,
        cell: ({ row }) => {
          const course = row.original;
          return (
            <div className="flex items-center gap-1.5" onClick={(e) => e.stopPropagation()}>
              <Link
                href={`${coursesBasePath}/${encodeURIComponent(course.slug)}`}
                aria-label="View course content"
                title="View curriculum & labs"
                className="inline-flex size-8 items-center justify-center rounded-lg border border-border bg-card text-muted-foreground transition-colors hover:border-brand hover:bg-brand-tint/30 hover:text-brand"
              >
                <Eye className="size-4" />
              </Link>
              <Link
                href={`${coursesBasePath}/${encodeURIComponent(course.slug)}/edit`}
                aria-label="Edit course"
                title="Edit course details"
                className="inline-flex size-8 items-center justify-center rounded-lg border border-border bg-card text-muted-foreground transition-colors hover:border-brand hover:bg-brand-tint/30 hover:text-brand"
              >
                <Pencil className="size-4" />
              </Link>
            </div>
          );
        },
      },
    ],
    [coursesBasePath, isAdminView],
  );

  const toolbarActions = (
    <div className="flex flex-1 flex-wrap items-center gap-2.5">
      <div className="relative min-w-[220px] flex-1 sm:max-w-xs">
        <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          value={search}
          onChange={(e) => changeSearch(e.target.value)}
          placeholder="Search by course name or code..."
          className="h-9 pl-9 pr-3 rounded-xl text-sm"
        />
      </div>

      {(!isAdminView || courseType !== "skillos") && (
        <>
          <div className="shrink-0">
            <Select value={departmentId} onValueChange={(val) => changeDepartment(val || "all")}>
              <SelectTrigger
                className={cn(
                  "h-9 min-w-[190px] rounded-xl text-sm font-medium justify-between bg-card transition-colors",
                  departmentId !== "all"
                    ? "border-brand/60 text-brand font-semibold bg-brand-tint/30"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                <SelectValue placeholder="Select Department">
                  {departmentLabel}
                </SelectValue>
              </SelectTrigger>
              <SelectContent align="start" className="min-w-[max(var(--anchor-width),16rem)] w-auto max-w-sm">
                <SelectItem value="all">All Departments</SelectItem>
                {departments.map((dept) => (
                  <SelectItem key={dept.id} value={String(dept.id)}>
                    {dept.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="shrink-0">
            <Select value={semester} onValueChange={(val) => changeSemester(val || "all")}>
              <SelectTrigger
                className={cn(
                  "h-9 min-w-[140px] rounded-xl text-sm font-medium justify-between bg-card transition-colors",
                  semester !== "all"
                    ? "border-brand/60 text-brand font-semibold bg-brand-tint/30"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                <SelectValue placeholder="Select Semester">
                  {semesterLabel}
                </SelectValue>
              </SelectTrigger>
              <SelectContent align="start" className="min-w-[max(var(--anchor-width),11rem)] w-auto max-w-xs">
                <SelectItem value="all">All Semesters</SelectItem>
                {SEMESTERS.map((sem) => (
                  <SelectItem key={sem} value={String(sem)}>
                    Semester {sem}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </>
      )}

      {hasActiveFilters && (
        <Button
          variant="ghost"
          onClick={resetFilters}
          className="h-9 gap-1.5 rounded-xl px-3 text-sm font-medium text-muted-foreground hover:text-foreground cursor-pointer"
        >
          <RotateCcw className="size-3.5" />
          Reset
        </Button>
      )}
    </div>
  );

  return (
    <div className="flex flex-col gap-6">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
              {isAdminView ? "Courses" : "Institute Courses"}
            </h1>
            <Badge variant="secondary" className="font-semibold text-brand">
              {isAdminView ? "Admin Portal" : "College Portal"}
            </Badge>
          </div>
          <p className="mt-1 text-sm text-muted-foreground">
            {isAdminView
              ? "Manage university and SkillOS courses, curriculum modules, interactive coding labs, and assignments."
              : "Manage your college course curriculum, interactive coding labs, and student submissions."}
          </p>
        </div>

        <Link href={`${coursesBasePath}/new`}>
          <Button className="h-9 gap-2 rounded-xl bg-brand px-4 text-sm font-semibold text-white shadow-2xs hover:bg-brand-light cursor-pointer">
            <Plus className="size-4" />
            Add Course
          </Button>
        </Link>
      </div>

      {/* Category Switcher (Admin Portal) */}
      {isAdminView && (
        <div className="flex flex-wrap items-center gap-2">
          {(
            [
              { id: "all", label: "All Courses" },
              { id: "skillos", label: "SkillOS Courses" },
              { id: "university", label: "University Courses" },
            ] as const
          ).map((tab) => {
            const active = courseType === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => changeCourseType(tab.id)}
                className={cn(
                  "rounded-xl px-4 py-2 text-xs font-semibold transition-all cursor-pointer",
                  active
                    ? "bg-brand text-white shadow-2xs"
                    : "border border-border bg-card text-muted-foreground hover:bg-muted/40 hover:text-foreground"
                )}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      )}

      {/* Main DataTable */}
      {isError ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-border bg-card p-12 text-center shadow-2xs">
          <div className="size-12 rounded-full bg-destructive/10 text-destructive flex items-center justify-center mb-3">
            <Filter className="size-6" />
          </div>
          <h3 className="text-base font-semibold text-foreground">Failed to load courses</h3>
          <p className="mt-1 text-sm text-muted-foreground max-w-sm">
            {error instanceof Error ? error.message : "An error occurred while loading the courses table."}
          </p>
          <Button variant="outline" onClick={resetFilters} className="mt-4 h-9 rounded-xl px-4 text-sm font-medium">
            Try Again
          </Button>
        </div>
      ) : (
        <DataTable
          key={pageSize}
          columns={columns}
          data={data?.items ?? []}
          isLoading={isLoading}
          showToolbar={true}
          showToolbarSearch={false}
          toolbarActions={toolbarActions}
          showPagination={false}
          pageSize={pageSize}
          manualSorting={true}
          state={{ sorting }}
          onSortingChange={handleSortingChange}
          enableDensity={true}
          defaultDensity="comfortable"
          enableExport={true}
          exportFilename="institute-courses.csv"
          emptyStateEntityName="courses"
          emptyStateHeading="No courses found"
          emptyStateDescription={
            hasActiveFilters
              ? "No courses match your active search or filters."
              : "No courses have been created for your institute yet."
          }
          emptyStateActionLabel={hasActiveFilters ? "Reset Filters" : "Add Course"}
          onEmptyStateAction={
            hasActiveFilters ? resetFilters : () => router.push(`${coursesBasePath}/new`)
          }
          onRowClick={(row) => router.push(`${coursesBasePath}/${encodeURIComponent(row.slug)}`)}
          className="rounded-2xl shadow-2xs"
        />
      )}

      {data && data.totalPages > 1 && (
        <PaginationBar
          page={data.page}
          totalPages={data.totalPages}
          pageSize={pageSize}
          pageSizeOptions={PAGE_SIZE_OPTIONS}
          hrefForPage={hrefForPage}
          onPageChange={setPage}
          onPageSizeChange={changePageSize}
          busy={isFetching}
          ariaLabel="Courses pages"
        />
      )}
    </div>
  );
}
