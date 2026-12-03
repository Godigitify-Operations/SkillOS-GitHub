"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  BookOpen,
  CheckCircle2,
  ClipboardList,
  Code2,
  Eye,
  FileText,
  Layers,
  Loader2,
  Pencil,
  Plus,
  RotateCcw,
  Search,
  X,
} from "lucide-react";
import { DataTable, type ColumnDef } from "@/components/ui/data-table";
import { PaginationBar } from "@/components/shared/pagination-bar";
import { DotPill } from "@/components/shared/status-pill";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import type { InstituteCourseTableRowDto } from "@/services/institute-courses-api";
import { INSTITUTE_COURSES_PATH } from "@/lib/routes";
import { cn } from "@/lib/utils";
import { useDebouncedValue } from "@/lib/use-debounced-value";
import { useInstituteCoursesTable, useInstituteDepartments } from "../hooks/use-institute-courses";

const SEMESTERS = [1, 2, 3, 4, 5, 6, 7, 8];
const PAGE_SIZE_OPTIONS = [10, 20, 50] as const;
const DEFAULT_PAGE_SIZE = 10;
const SEARCH_DEBOUNCE_MS = 300;
/** Below this the search is not sent — one or two letters match nearly every course. */
const MIN_SEARCH_LENGTH = 2;

function hrefForPage(page: number): string {
  return `${INSTITUTE_COURSES_PATH}?page=${page}`;
}

function courseViewHref(slug: string): string {
  return `${INSTITUTE_COURSES_PATH}/${encodeURIComponent(slug)}`;
}

function courseEditHref(slug: string): string {
  return `${INSTITUTE_COURSES_PATH}/${encodeURIComponent(slug)}/edit`;
}

export function InstituteCoursesTablePage() {
  const router = useRouter();

  const [search, setSearch] = useState("");
  const [departmentId, setDepartmentId] = useState<string>("all");
  const [semester, setSemester] = useState<string>("all");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState<number>(DEFAULT_PAGE_SIZE);

  const debouncedSearch = useDebouncedValue(search.trim(), SEARCH_DEBOUNCE_MS);
  const effectiveSearch = debouncedSearch.length >= MIN_SEARCH_LENGTH ? debouncedSearch : undefined;

  // Paging is server-side: the API returns one page plus the total, so every course is reachable.
  const queryParams = useMemo(() => ({
    search: effectiveSearch,
    fieldOfStudyId: departmentId !== "all" ? Number(departmentId) : undefined,
    semester: semester !== "all" ? Number(semester) : undefined,
    page,
    pageSize,
  }), [effectiveSearch, departmentId, semester, page, pageSize]);

  const { data, isLoading, isError, isFetching, error, refetch } = useInstituteCoursesTable(queryParams);
  const { data: departments = [] } = useInstituteDepartments();

  // A filter change starts again from page 1 — page 4 of the old result may not exist in the new one.
  const changeSearch = (value: string) => { setSearch(value); setPage(1); };
  const changeDepartment = (value: string) => { setDepartmentId(value); setPage(1); };
  const changeSemester = (value: string) => { setSemester(value); setPage(1); };
  const changePageSize = (value: number) => { setPageSize(value); setPage(1); };

  const resetFilters = () => {
    setSearch("");
    setDepartmentId("all");
    setSemester("all");
    setPage(1);
  };

  const hasActiveFilters = Boolean(search) || departmentId !== "all" || semester !== "all";

  const departmentLabel = useMemo(() => {
    if (!departmentId || departmentId === "all") return "All Departments";
    const found = departments.find((d) => String(d.id) === departmentId);
    return found ? found.name : "All Departments";
  }, [departmentId, departments]);

  const semesterLabel = useMemo(() => {
    if (!semester || semester === "all") return "All Semesters";
    return `Semester ${semester}`;
  }, [semester]);

  const columns: ColumnDef<InstituteCourseTableRowDto>[] = useMemo(
    () => [
      {
        accessorKey: "courseCode",
        header: "Code",
        meta: { label: "Code" },
        cell: ({ row }) => (
          <span className="inline-flex items-center rounded-md border border-[#DCE3FD] bg-[#ECF1FE] px-2 py-0.5 font-mono text-[11px] font-semibold tracking-tight text-[#3346C9] whitespace-nowrap">
            {row.original.courseCode || "N/A"}
          </span>
        ),
      },
      {
        accessorKey: "title",
        header: "Course",
        meta: { label: "Course" },
        cell: ({ row }) => {
          const course = row.original;
          return (
            <div className="flex min-w-[205px] max-w-[290px] flex-col gap-0.5">
              <Link
                href={courseViewHref(course.slug)}
                onClick={(e) => e.stopPropagation()}
                className="truncate text-[13.5px] font-semibold text-[#16163A] transition-colors hover:text-[#3346C9]"
                title={course.title}
              >
                {course.title}
              </Link>
              <span
                className="truncate text-xs text-[#5B5F7A]"
                title={course.departmentName || "General Department"}
              >
                {course.departmentName || "General Department"}
              </span>
            </div>
          );
        },
      },
      {
        accessorKey: "semester",
        header: "Semester",
        meta: { label: "Semester" },
        cell: ({ row }) => (
          <span className="inline-flex items-center rounded-md border border-[#DDD6FE]/70 bg-[#F5F3FF] px-2 py-0.5 text-xs font-semibold text-[#6D28D9] whitespace-nowrap">
            Sem {row.original.semester}
          </span>
        ),
      },
      {
        accessorKey: "credits",
        header: "Credits",
        meta: { label: "Credits" },
        cell: ({ row }) => (
          <span className="text-xs font-semibold tabular-nums text-foreground whitespace-nowrap">
            {row.original.credits ? `${row.original.credits} Cr` : "—"}
          </span>
        ),
      },
      {
        id: "curriculum",
        accessorFn: (row) => `${row.totalModules} modules, ${row.totalLabs} labs`,
        header: "Curriculum & Labs",
        meta: { label: "Curriculum & Labs" },
        cell: ({ row }) => {
          const c = row.original;
          return (
            <div className="flex items-center gap-2 whitespace-nowrap text-xs">
              <span
                className={cn(
                  "inline-flex items-center gap-1 font-medium tabular-nums",
                  c.totalModules > 0 ? "text-foreground" : "text-muted-foreground/70",
                )}
              >
                <Layers className={cn("size-3.5", c.totalModules > 0 ? "text-brand" : "text-muted-foreground/60")} />
                {c.totalModules} {c.totalModules === 1 ? "Mod" : "Mods"}
              </span>
              <span
                className={cn(
                  "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium tabular-nums",
                  c.totalLabs > 0
                    ? "bg-brand/10 text-brand font-semibold"
                    : "bg-slate-100/80 text-muted-foreground/80 dark:bg-muted",
                )}
              >
                <Code2 className="size-3" />
                {c.totalLabs} {c.totalLabs === 1 ? "Lab" : "Labs"}
              </span>
            </div>
          );
        },
      },
      {
        id: "content",
        accessorFn: (row) => `${row.totalAssignments} assignments, ${row.totalResources} resources`,
        header: "Coursework",
        meta: { label: "Coursework" },
        cell: ({ row }) => {
          const c = row.original;
          return (
            <div className="flex items-center gap-3 whitespace-nowrap text-xs tabular-nums">
              <span
                className={cn(
                  "inline-flex items-center gap-1",
                  c.totalAssignments > 0 ? "font-medium text-foreground" : "text-muted-foreground/75",
                )}
                title={`${c.totalAssignments} Assignments`}
              >
                <ClipboardList className="size-3.5 opacity-75" />
                {c.totalAssignments}
                <span className="hidden xl:inline">
                  {c.totalAssignments === 1 ? "Task" : "Tasks"}
                </span>
              </span>
              <span
                className={cn(
                  "inline-flex items-center gap-1",
                  c.totalResources > 0 ? "font-medium text-foreground" : "text-muted-foreground/75",
                )}
                title={`${c.totalResources} Resources`}
              >
                <FileText className="size-3.5 opacity-75" />
                {c.totalResources}
                <span className="hidden xl:inline">
                  {c.totalResources === 1 ? "Doc" : "Docs"}
                </span>
              </span>
            </div>
          );
        },
      },
      {
        accessorKey: "isActive",
        header: "Status",
        meta: { label: "Status" },
        cell: ({ row }) => (
          <DotPill
            tone={row.original.isActive ? "positive" : "neutral"}
            label={row.original.isActive ? "Active" : "Inactive"}
            className="whitespace-nowrap py-0.5"
          />
        ),
      },
      {
        id: "action",
        header: () => <span className="ml-auto block text-right">Actions</span>,
        enableHiding: false,
        cell: ({ row }) => {
          const course = row.original;
          return (
            <TooltipProvider delay={250}>
              <div
                className="flex items-center justify-end gap-1.5"
                onClick={(e) => e.stopPropagation()}
              >
                <Tooltip>
                  <TooltipTrigger
                    render={
                      <Link
                        href={courseViewHref(course.slug)}
                        aria-label={`View ${course.title} curriculum & labs`}
                        className="inline-flex size-8 items-center justify-center rounded-md border border-[#E2E4F0] bg-[#F7F8FE] text-[#5B5F7A] transition-colors hover:border-[#3346C9]/50 hover:bg-[#ECF1FE] hover:text-[#3346C9]"
                      />
                    }
                  >
                    <Eye className="size-3.5" />
                  </TooltipTrigger>
                  <TooltipContent>View curriculum &amp; labs</TooltipContent>
                </Tooltip>

                <Tooltip>
                  <TooltipTrigger
                    render={
                      <Link
                        href={courseEditHref(course.slug)}
                        aria-label={`Edit ${course.title}`}
                        className="inline-flex size-8 items-center justify-center rounded-md border border-[#E2E4F0] bg-[#F7F8FE] text-[#5B5F7A] transition-colors hover:border-[#3346C9]/50 hover:bg-[#ECF1FE] hover:text-[#3346C9]"
                      />
                    }
                  >
                    <Pencil className="size-3.5" />
                  </TooltipTrigger>
                  <TooltipContent>Edit course details</TooltipContent>
                </Tooltip>
              </div>
            </TooltipProvider>
          );
        },
      },
    ],
    [],
  );

  const totalCount = data?.totalCount ?? 0;
  const visibleItems = useMemo(() => data?.items ?? [], [data?.items]);
  const startIndex = totalCount === 0 ? 0 : (page - 1) * pageSize + 1;
  const endIndex = Math.min(page * pageSize, totalCount);

  const courseStats = useMemo(() => {
    const activeCount = visibleItems.filter((c) => c.isActive).length;
    const totalModules = visibleItems.reduce((sum, c) => sum + c.totalModules, 0);
    const totalLabs = visibleItems.reduce((sum, c) => sum + c.totalLabs, 0);
    const totalTasks = visibleItems.reduce((sum, c) => sum + c.totalAssignments, 0);
    return { activeCount, totalModules, totalLabs, totalTasks };
  }, [visibleItems]);

  const tableHeader = (
    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border/60 pb-3.5">
      <div className="flex items-center gap-2.5">
        <div className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-[#ECF1FE] text-[#3346C9]">
          <BookOpen className="size-4" />
        </div>
        <div className="flex items-center gap-2">
          <h2 className="text-[15px] font-bold text-[#16163A]">
            Course Catalog
          </h2>
          <span className="rounded-full bg-[#F7F8FE] px-2.5 py-0.5 text-xs font-semibold tabular-nums text-[#5B5F7A]">
            {isLoading ? "..." : `${totalCount} ${totalCount === 1 ? "course" : "courses"}`}
          </span>
          {isFetching && !isLoading && (
            <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
              <Loader2 className="size-3 animate-spin" />
              Updating
            </span>
          )}
        </div>
      </div>

      {!isLoading && totalCount > 0 && visibleItems.length > 0 && (
        <span className="text-xs font-medium tabular-nums text-muted-foreground">
          Showing {startIndex}–{endIndex} of {totalCount}
        </span>
      )}
    </div>
  );

  const toolbarFilters = (
    <div className="flex flex-1 flex-wrap items-center gap-2.5">
      {/* Search */}
      <div className="relative min-w-[210px] flex-1 sm:max-w-[260px]">
        <Search className="pointer-events-none absolute left-3 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
        <Input
          value={search}
          onChange={(e) => changeSearch(e.target.value)}
          placeholder="Search courses or codes..."
          className="h-9 rounded-lg bg-background pl-8.5 pr-8 text-xs sm:text-sm"
        />
        {search && (
          <button
            type="button"
            onClick={() => changeSearch("")}
            aria-label="Clear search"
            className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-0.5 text-muted-foreground hover:bg-muted hover:text-foreground cursor-pointer"
          >
            <X className="size-3.5" />
          </button>
        )}
      </div>

      {/* Department Filter */}
      <Select value={departmentId} onValueChange={(val) => changeDepartment(val || "all")}>
        <SelectTrigger
          className={cn(
            "h-9 min-w-[185px] rounded-lg text-xs font-medium justify-between bg-background transition-colors",
            departmentId !== "all"
              ? "border-brand/60 bg-brand/5 font-semibold text-brand"
              : "text-muted-foreground hover:text-foreground",
          )}
        >
          <SelectValue placeholder="All Departments">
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

      {/* Semester Filter */}
      <Select value={semester} onValueChange={(val) => changeSemester(val || "all")}>
        <SelectTrigger
          className={cn(
            "h-9 min-w-[140px] rounded-lg text-xs font-medium justify-between bg-background transition-colors",
            semester !== "all"
              ? "border-brand/60 bg-brand/5 font-semibold text-brand"
              : "text-muted-foreground hover:text-foreground",
          )}
        >
          <SelectValue placeholder="All Semesters">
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

      {hasActiveFilters && (
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={resetFilters}
          className="h-9 gap-1.5 rounded-xl px-2.5 text-xs text-muted-foreground hover:text-foreground cursor-pointer"
        >
          <RotateCcw className="size-3.5" />
          Reset
        </Button>
      )}
    </div>
  );

  return (
    <div className="flex flex-col gap-5 pt-2">
      {/* Page Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-2xl font-bold tracking-tight text-[#16163A] sm:text-[28px]">
              Institute Courses
            </h1>
            <span className="rounded-full border border-[#DCE3FD] bg-[#ECF1FE] px-2.5 py-0.5 text-xs font-semibold text-[#3346C9]">
              College Portal
            </span>
          </div>
          <p className="mt-1 text-sm text-[#5B5F7A]">
            Manage your college course curriculum, interactive coding labs, and student submissions.
          </p>
        </div>

        <Link href={`${INSTITUTE_COURSES_PATH}/new`} className="self-start sm:self-auto">
          <Button className="h-10 gap-2 rounded-md bg-[#3346C9] px-4.5 text-sm font-semibold text-white shadow-xs transition-all hover:bg-[#2838A6] cursor-pointer">
            <Plus className="size-4" />
            Add Course
          </Button>
        </Link>
      </div>

      {/* 4 KPI Summary Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="flex flex-col justify-between rounded-[18px] border border-[#DCE3FD] bg-gradient-to-br from-[#EEF2FF] via-[#F7F9FF] to-white p-5 shadow-[0px_4px_16px_0px_rgba(51,70,201,0.08)]">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-[#3346C9]">
              Total Courses
            </span>
            <div className="flex size-9 items-center justify-center rounded-[10px] bg-[#3346C9] text-white shadow-xs">
              <BookOpen className="size-4" />
            </div>
          </div>
          <div className="mt-3 flex min-h-[34px] items-center gap-2.5">
            <span className="text-2xl font-bold tabular-nums text-[#16163A]">
              {isLoading ? "..." : totalCount}
            </span>
            <span className="rounded-full bg-white/90 px-2 py-0.5 text-[11px] font-semibold text-[#3346C9] ring-1 ring-[#DCE3FD]">
              {departments.length || 1} depts
            </span>
          </div>
          <p className="mt-1.5 text-xs text-[#5B5F7A]">Published college catalog</p>
        </div>

        <div className="flex flex-col justify-between rounded-[18px] border border-[#A7F3D0] bg-gradient-to-br from-[#ECFDF5] via-[#F4FDF9] to-white p-5 shadow-[0px_4px_16px_0px_rgba(16,185,129,0.08)]">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-[#047857]">
              Active Curriculum
            </span>
            <div className="flex size-9 items-center justify-center rounded-[10px] bg-[#10B981] text-white shadow-xs">
              <CheckCircle2 className="size-4" />
            </div>
          </div>
          <div className="mt-3 flex min-h-[34px] items-center gap-2.5">
            <span className="text-2xl font-bold tabular-nums text-[#16163A]">
              {isLoading ? "..." : courseStats.activeCount}
            </span>
            <span className="inline-flex items-center gap-1 rounded-full bg-white/90 px-2 py-0.5 text-[11px] font-semibold text-[#059669] ring-1 ring-[#A7F3D0]">
              <span className="size-1.5 rounded-full bg-[#10B981]" aria-hidden="true" />
              On this page
            </span>
          </div>
          <p className="mt-1.5 text-xs text-[#047857]/80">Ready for student enrollment</p>
        </div>

        <div className="flex flex-col justify-between rounded-[18px] border border-[#DDD6FE] bg-gradient-to-br from-[#F5F3FF] via-[#FAF8FF] to-white p-5 shadow-[0px_4px_16px_0px_rgba(109,40,217,0.08)]">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-[#6D28D9]">
              Syllabus Modules
            </span>
            <div className="flex size-9 items-center justify-center rounded-[10px] bg-[#6D28D9] text-white shadow-xs">
              <Layers className="size-4" />
            </div>
          </div>
          <div className="mt-3 flex min-h-[34px] items-center gap-2.5">
            <span className="text-2xl font-bold tabular-nums text-[#16163A]">
              {isLoading ? "..." : courseStats.totalModules}
            </span>
          </div>
          <p className="mt-1.5 text-xs text-[#5B5F7A]">Structured units on page</p>
        </div>

        <div className="flex flex-col justify-between rounded-[18px] border border-[#FDE68A] bg-gradient-to-br from-[#FFFBEB] via-[#FFFDF5] to-white p-5 shadow-[0px_4px_16px_0px_rgba(245,158,11,0.08)]">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-[#B45309]">
              Labs &amp; Tasks
            </span>
            <div className="flex size-9 items-center justify-center rounded-[10px] bg-[#F59E0B] text-white shadow-xs">
              <Code2 className="size-4" />
            </div>
          </div>
          <div className="mt-3 flex min-h-[34px] items-center gap-2.5">
            <span className="text-2xl font-bold tabular-nums text-[#16163A]">
              {isLoading ? "..." : courseStats.totalLabs}
            </span>
            <span className="rounded-full bg-white/90 px-2 py-0.5 text-[11px] font-semibold text-[#B45309] ring-1 ring-[#FDE68A]">
              {isLoading ? "..." : `${courseStats.totalTasks} tasks`}
            </span>
          </div>
          <p className="mt-1.5 text-xs text-[#5B5F7A]">Interactive coding sandboxes</p>
        </div>
      </div>

      {/* Unified Table Card (or Error Panel) */}
      {isError ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-border bg-card p-12 text-center shadow-xs">
          <div className="mb-3 flex size-12 items-center justify-center rounded-full bg-destructive/10 text-destructive">
            <AlertCircle className="size-6" />
          </div>
          <h3 className="text-base font-semibold text-foreground">Failed to load courses</h3>
          <p className="mt-1 max-w-sm text-xs text-muted-foreground">
            {error instanceof Error ? error.message : "An error occurred while loading the courses table."}
          </p>
          <div className="mt-4 flex items-center gap-2">
            <Button type="button" variant="default" size="sm" onClick={() => refetch()} className="rounded-xl bg-brand text-white hover:bg-brand/90">
              Try Again
            </Button>
            {hasActiveFilters && (
              <Button type="button" variant="outline" size="sm" onClick={resetFilters} className="rounded-xl">
                Clear Filters
              </Button>
            )}
          </div>
        </div>
      ) : (
        <DataTable
          key={pageSize}
          columns={columns}
          data={visibleItems}
          getRowId={(row) => row.id}
          isLoading={isLoading}
          header={tableHeader}
          showToolbar={true}
          showToolbarSearch={false}
          toolbarActions={toolbarFilters}
          showFilterIndicator={false}
          showPagination={false}
          enableColumnPinning={false}
          enableExport={true}
          exportVisibleOnly={true}
          exportFilename="institute-courses.csv"
          pageSize={pageSize}
          className="rounded-[18px] border-[#EDEBF8] shadow-[0px_4px_16px_0px_rgba(79,47,224,0.06)] [&_th]:!px-3.5 [&_td]:!px-3.5 [&_td]:!py-3 [&_th]:!h-11 [&_th]:!text-[11px] [&_th]:!font-semibold [&_th]:!uppercase [&_th]:!tracking-wider [&_th]:!text-[#3F4670]"
          headerClassName="bg-[#EEF2FF]/75 dark:bg-muted/40 [&_th]:!bg-transparent"
          emptyStateEntityName="courses"
          emptyStateHeading={hasActiveFilters ? "No matching courses" : "No courses added yet"}
          emptyStateDescription={
            hasActiveFilters
              ? "Try adjusting your search term, department, or semester filter."
              : "Create your first institute course to start building modules, labs, and assignments."
          }
          emptyStateActionLabel={hasActiveFilters ? "Clear Filters" : "Add Course"}
          onEmptyStateAction={
            hasActiveFilters
              ? resetFilters
              : () => router.push(`${INSTITUTE_COURSES_PATH}/new`)
          }
          onRowClick={(row) => router.push(courseViewHref(row.slug))}
          renderMobileItem={(course) => (
            <div
              onClick={() => router.push(courseViewHref(course.slug))}
              className="flex flex-col gap-3 rounded-xl border border-border/80 bg-card p-4 transition-colors hover:border-brand/40 cursor-pointer"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="rounded-md border border-slate-200/90 bg-slate-100/80 px-2 py-0.5 font-mono text-[11px] font-semibold text-slate-700 dark:border-border dark:bg-muted dark:text-slate-300">
                    {course.courseCode || "N/A"}
                  </span>
                  <span className="rounded-md bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-700 dark:bg-muted dark:text-slate-300">
                    Sem {course.semester}
                  </span>
                </div>
                <DotPill
                  tone={course.isActive ? "positive" : "neutral"}
                  label={course.isActive ? "Active" : "Inactive"}
                  className="py-0.5"
                />
              </div>

              <div>
                <h3 className="text-sm font-semibold text-foreground">{course.title}</h3>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  {course.departmentName || "General Department"}
                  {course.credits ? ` • ${course.credits} Cr` : ""}
                </p>
              </div>

              <div className="flex items-center justify-between border-t border-border/60 pt-2.5">
                <div className="flex items-center gap-3 text-xs text-muted-foreground">
                  <span className="inline-flex items-center gap-1 font-medium text-foreground">
                    <Layers className="size-3.5 text-brand" />
                    {course.totalModules} Mod
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Code2 className="size-3.5" />
                    {course.totalLabs} Labs
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <ClipboardList className="size-3.5" />
                    {course.totalAssignments}
                  </span>
                </div>
                <div className="flex items-center gap-1.5" onClick={(e) => e.stopPropagation()}>
                  <Link
                    href={courseViewHref(course.slug)}
                    aria-label={`View ${course.title}`}
                    className="inline-flex size-8 items-center justify-center rounded-lg border border-border bg-background text-muted-foreground hover:border-brand/50 hover:text-brand"
                  >
                    <Eye className="size-3.5" />
                  </Link>
                  <Link
                    href={courseEditHref(course.slug)}
                    aria-label={`Edit ${course.title}`}
                    className="inline-flex size-8 items-center justify-center rounded-lg border border-border bg-background text-muted-foreground hover:border-brand/50 hover:text-brand"
                  >
                    <Pencil className="size-3.5" />
                  </Link>
                </div>
              </div>
            </div>
          )}
        />
      )}

      {data && totalCount > 0 && (data.totalPages > 1 || pageSize !== DEFAULT_PAGE_SIZE) && (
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
