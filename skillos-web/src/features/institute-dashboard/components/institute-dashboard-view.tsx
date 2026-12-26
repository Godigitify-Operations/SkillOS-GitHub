"use client";

import { useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowUpRight } from "lucide-react";
import { useSession } from "@/lib/auth/use-session";
import { useMyProfile } from "@/features/account/data/queries";
import { useCohorts } from "@/features/cohorts/data/queries";
import { useContestProblemBank } from "@/features/institute-contests/data/queries";
import { useInstituteContests } from "@/features/institute-contests/hooks/use-institute-contests";
import { useInstituteDashboardQuery } from "../hooks/use-institute-dashboard";
import { useInstituteCoursesTable } from "@/features/institute-courses/hooks/use-institute-courses";
import {
  useInstituteBatches,
  useInstituteStudents,
} from "@/features/institute-students/data/queries";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  INSTITUTE_CONTESTS_PATH,
  INSTITUTE_COURSES_PATH,
  INSTITUTE_STUDENTS_PATH,
} from "@/lib/routes";
import { formatRelativeTime } from "@/lib/date-format";
import { cn } from "@/lib/utils";
import { CampusLicenseCard } from "./campus-license-card";
import { ContentOverviewDonutCard } from "./content-overview-donut-card";
import { EnrollmentTrendCard } from "./enrollment-trend-card";
import { RecentActivityCard, type ActivityItem } from "./recent-activity-card";

type DashboardTab =
  | "overview"
  | "batches"
  | "courses"
  | "assessments"
  | "labs"
  | "problems";

const TABS: { id: DashboardTab; label: string; iconSrc: string }[] = [
  { id: "overview", label: "Academic Overview", iconSrc: "/icons/institute-dashboard/tab-overview.svg" },
  { id: "batches", label: "Batches", iconSrc: "/icons/institute-dashboard/tab-batches.svg" },
  { id: "courses", label: "Courses", iconSrc: "/icons/institute-dashboard/tab-courses.svg" },
  { id: "assessments", label: "Assessments", iconSrc: "/icons/institute-dashboard/tab-assessments.svg" },
  { id: "labs", label: "Labs", iconSrc: "/icons/institute-dashboard/tab-labs.svg" },
  { id: "problems", label: "Problems", iconSrc: "/icons/institute-dashboard/tab-problems.svg" },
];

const QUICK_ACTIONS = [
  {
    key: "student",
    label: "+ Add Student",
    href: `${INSTITUTE_STUDENTS_PATH}?tab=roster`,
    bg: "bg-[#F1EDFF]",
    border: "border-[#6D28D9]",
    text: "text-[#6D28D9]",
    iconSrc: "/icons/institute-dashboard/qa-add-student.svg",
  },
  {
    key: "batch",
    label: "+ Add Batch",
    href: `${INSTITUTE_STUDENTS_PATH}?tab=batches&action=new-batch`,
    bg: "bg-[#E9F3FF]",
    border: "border-[#2563EB]",
    text: "text-[#2563EB]",
    iconSrc: "/icons/institute-dashboard/qa-add-batch.svg",
  },
  {
    key: "course",
    label: "+ Add Course",
    href: `${INSTITUTE_COURSES_PATH}/new`,
    bg: "bg-[#E7F8EC]",
    border: "border-[#15803D]",
    text: "text-[#15803D]",
    iconSrc: "/icons/institute-dashboard/qa-add-course.svg",
  },
  {
    key: "lab",
    label: "+ Add Lab",
    href: INSTITUTE_COURSES_PATH,
    bg: "bg-[#FFF4E5]",
    border: "border-[#EA7A0C]",
    text: "text-[#EA7A0C]",
    iconSrc: "/icons/institute-dashboard/qa-add-lab.svg",
  },
  {
    key: "assignment",
    label: "+ Add Assignment",
    href: INSTITUTE_COURSES_PATH,
    bg: "bg-[#FFEAF0]",
    border: "border-[#E11D48]",
    text: "text-[#E11D48]",
    iconSrc: "/icons/institute-dashboard/qa-add-assignment.svg",
  },
  {
    key: "problem",
    label: "+ Add Problem",
    href: `${INSTITUTE_CONTESTS_PATH}/new`,
    bg: "bg-[#F1EDFF]",
    border: "border-[#6D28D9]",
    text: "text-[#6D28D9]",
    iconSrc: "/icons/institute-dashboard/qa-add-problem.svg",
  },
] as const;

export function InstituteDashboardView() {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<DashboardTab>("overview");
  const [coursePickerTarget, setCoursePickerTarget] = useState<"lab" | "assignment" | null>(null);
  const { user } = useSession();
  const { data: profile } = useMyProfile();

  const { data: studentsData } = useInstituteStudents({ page: 1, pageSize: 1 });
  const { data: batchesData } = useInstituteBatches();
  const { data: cohortsData } = useCohorts({ page: 1, pageSize: 1 });
  const { data: coursesData } = useInstituteCoursesTable({ page: 1, pageSize: 12 });
  const { contests, totalCount: contestsCount } = useInstituteContests({ page: 1, pageSize: 6 });
  const { data: problemBank = [] } = useContestProblemBank();
  const { data: dashboardData } = useInstituteDashboardQuery();

  const firstName = useMemo(() => {
    const profileFirst = profile?.firstName?.trim();
    if (profileFirst) return profileFirst;
    const profileFull = profile?.fullName?.trim();
    if (profileFull) return profileFull.split(/\s+/)[0];
    const raw = user?.userName?.trim() || "Admin";
    if (raw.includes("@")) {
      const localPart = raw.split("@")[0];
      return localPart
        .split(/[._-]+/)
        .filter(Boolean)
        .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
        .join(" ");
    }
    return raw.split(/\s+/)[0];
  }, [profile?.firstName, profile?.fullName, user?.userName]);

  const universityName = batchesData?.universityName?.trim() || "Your University";
  const totalStudents = studentsData?.totalCount ?? 0;
  const totalMentors = cohortsData?.summary?.assignedFaculty ?? 0;
  const totalBatches = batchesData?.batches?.length ?? 0;
  const courseItems = useMemo(() => coursesData?.items ?? [], [coursesData?.items]);
  const totalCourses = coursesData?.totalCount ?? courseItems.length;

  const recentActivities = useMemo<ActivityItem[]>(
    () =>
      (dashboardData?.recentActivity ?? []).map((item) => ({
        id: item.id,
        title: item.title,
        timeAgo: formatRelativeTime(item.occurredAtIso),
        icon: item.icon,
      })),
    [dashboardData?.recentActivity],
  );

  const kpiCards = [
    {
      label: "Total Students",
      value: totalStudents.toLocaleString(),
      iconSrc: "/icons/institute-dashboard/stat-students.svg",
    },
    {
      label: "Faculty Mentors",
      value: totalMentors.toLocaleString(),
      iconSrc: "/icons/institute-dashboard/stat-mentors.svg",
    },
    {
      label: "Batches",
      value: totalBatches.toLocaleString(),
      iconSrc: "/icons/institute-dashboard/stat-batches.svg",
    },
    {
      label: "Courses",
      value: totalCourses.toLocaleString(),
      iconSrc: "/icons/institute-dashboard/stat-courses.svg",
    },
  ];

  return (
    <div className="flex flex-col gap-4 py-1">
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,1fr)_340px] 2xl:grid-cols-[minmax(0,1fr)_360px]">
        {/* Left Column */}
        <div className="flex min-w-0 flex-col gap-4">
          {/* Section - Greeting */}
          <section className="rounded-[14px] border border-[#EEEDF5] bg-white px-6 py-5 shadow-[0px_6px_24px_0px_rgba(76,29,149,0.06)]">
            <h1 className="text-2xl font-extrabold tracking-[-0.03em] text-[#111027] sm:text-[32px] sm:leading-[1.18]">
              Hello, {firstName}!
            </h1>
            <p className="mt-1.5 text-sm text-[#4B4A63] sm:text-[15px]">
              Here&apos;s what&apos;s happening at {universityName} today.
            </p>
          </section>

          {/* Section - Stat cards */}
          <section className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 xl:grid-cols-4">
            {kpiCards.map((card) => (
              <div
                key={card.label}
                className="relative flex items-center gap-3 rounded-2xl border border-[#EEEDF5] bg-white p-4 shadow-[0px_6px_24px_0px_rgba(76,29,149,0.06)]"
              >
                <Image
                  src={card.iconSrc}
                  alt=""
                  width={48}
                  height={48}
                  className="size-12 shrink-0 rounded-full"
                />
                <div className="min-w-0 flex-1">
                  <p className="text-[24px] leading-tight font-bold tracking-[-0.02em] tabular-nums text-[#111027]">
                    {card.value}
                  </p>
                  <p className="mt-0.5 truncate text-xs font-medium text-[#4B4A63]">
                    {card.label}
                  </p>
                </div>
              </div>
            ))}
          </section>

          {/* Section - Quick Actions */}
          <section className="rounded-2xl border border-[#EEEDF5] bg-white p-5 shadow-[0px_6px_24px_0px_rgba(76,29,149,0.06)]">
            <div className="flex items-center gap-2">
              <h2 className="text-[19px] font-bold tracking-[-0.02em] text-[#111027]">
                Quick Actions
              </h2>
            </div>
            <p className="mt-1 text-sm text-[#4B4A63]">
              Create and manage key academic elements, all in one place.
            </p>

            <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
              {QUICK_ACTIONS.map((action) => {
                const isCourseScoped = action.key === "lab" || action.key === "assignment";
                const cardClass = cn(
                  "flex h-[108px] flex-col items-center justify-center gap-2.5 rounded-[14px] border border-dashed px-2 text-center transition-transform hover:-translate-y-0.5 cursor-pointer",
                  action.bg,
                  action.border,
                  action.text,
                );
                const inner = (
                  <>
                    <Image
                      src={action.iconSrc}
                      alt=""
                      width={32}
                      height={32}
                      className="size-8 shrink-0"
                    />
                    <span className="text-[13.5px] leading-tight font-semibold">{action.label}</span>
                  </>
                );
                if (isCourseScoped) {
                  return (
                    <button
                      key={action.key}
                      type="button"
                      onClick={() => setCoursePickerTarget(action.key)}
                      className={cardClass}
                    >
                      {inner}
                    </button>
                  );
                }
                return (
                  <Link key={action.key} href={action.href} className={cardClass}>
                    {inner}
                  </Link>
                );
              })}
            </div>
          </section>

          {/* Nav Tabs */}
          <nav
            aria-label="Dashboard sections"
            className="flex flex-wrap items-center justify-between gap-1 border-b border-[#E8F2FF] pt-1"
          >
            {TABS.map((tab) => {
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={cn(
                    "inline-flex shrink-0 items-center gap-2 border-b-[3px] px-3.5 py-2.5 text-[14.5px] transition-colors cursor-pointer",
                    isActive
                      ? "border-[#3546CA] font-semibold text-[#3546CA]"
                      : "border-transparent font-medium text-[#4B4A63] hover:text-[#111027]",
                  )}
                >
                  <span
                    aria-hidden="true"
                    style={{
                      maskImage: `url(${tab.iconSrc})`,
                      WebkitMaskImage: `url(${tab.iconSrc})`,
                      maskSize: "contain",
                      WebkitMaskSize: "contain",
                      maskRepeat: "no-repeat",
                      WebkitMaskRepeat: "no-repeat",
                      maskPosition: "center",
                      WebkitMaskPosition: "center",
                    }}
                    className="size-5 shrink-0 bg-current"
                  />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </nav>

          {/* Section - Charts or Tab Summary */}
          {activeTab === "overview" ? (
            <div className="grid grid-cols-1 items-stretch gap-4 lg:grid-cols-[0.95fr_1.05fr]">
              <EnrollmentTrendCard points={dashboardData?.enrollmentTrend} />
              <ContentOverviewDonutCard
                coursesCount={dashboardData?.contentTotals.coursesCount ?? totalCourses}
                labsCount={dashboardData?.contentTotals.labsCount}
                assignmentsCount={dashboardData?.contentTotals.assignmentsCount}
                problemsCount={dashboardData?.contentTotals.problemsCount}
                contestsCount={dashboardData?.contentTotals.contestsCount ?? contestsCount}
              />
            </div>
          ) : (
            <section className="rounded-2xl border border-[#EEEDF5] bg-white p-6 shadow-[0px_6px_24px_0px_rgba(76,29,149,0.06)]">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="text-lg font-bold text-[#111027]">
                    {TABS.find((t) => t.id === activeTab)?.label}
                  </h3>
                  <p className="mt-1 text-sm text-[#4B4A63]">
                    Quick snapshot from your institution workspace.
                  </p>
                </div>
                <Link
                  href={
                    activeTab === "batches"
                      ? INSTITUTE_STUDENTS_PATH
                      : activeTab === "assessments"
                        ? INSTITUTE_CONTESTS_PATH
                        : activeTab === "problems"
                          ? `${INSTITUTE_CONTESTS_PATH}/new`
                          : INSTITUTE_COURSES_PATH
                  }
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#3546CA] px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#2A38A8]"
                >
                  Open Full View
                  <ArrowUpRight className="size-4" />
                </Link>
              </div>

              <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-3">
                {activeTab === "batches" &&
                  (batchesData?.batches ?? []).slice(0, 6).map((batch) => (
                    <Link
                      key={batch.id ?? batch.name}
                      href={batch.id ? `${INSTITUTE_STUDENTS_PATH}/${batch.id}` : INSTITUTE_STUDENTS_PATH}
                      className="rounded-xl border border-[#EEEDF5] bg-[#F9F9FC] p-4 transition-colors hover:border-[#3546CA]/40"
                    >
                      <p className="truncate font-semibold text-[#111027]">{batch.name}</p>
                      <p className="mt-1 text-xs text-[#4B4A63]">
                        {batch.studentCount} enrolled students
                      </p>
                    </Link>
                  ))}
                {activeTab === "courses" &&
                  courseItems.slice(0, 6).map((course) => (
                    <Link
                      key={course.id}
                      href={`${INSTITUTE_COURSES_PATH}/${encodeURIComponent(course.slug)}`}
                      className="rounded-xl border border-[#EEEDF5] bg-[#F9F9FC] p-4 transition-colors hover:border-[#3546CA]/40"
                    >
                      <p className="truncate font-semibold text-[#111027]">{course.title}</p>
                      <p className="mt-1 text-xs text-[#4B4A63]">
                        {course.totalLabs} labs • {course.totalAssignments} assignments
                      </p>
                    </Link>
                  ))}
                {activeTab === "assessments" &&
                  (contests.length === 0 ? (
                    <p className="col-span-full py-6 text-center text-sm text-[#4B4A63]">
                      No assessments or contests created yet.
                    </p>
                  ) : (
                    contests.slice(0, 6).map((contest) => (
                      <Link
                        key={contest.id}
                        href={`${INSTITUTE_CONTESTS_PATH}/${encodeURIComponent(contest.slug)}/monitor`}
                        className="rounded-xl border border-[#EEEDF5] bg-[#F9F9FC] p-4 transition-colors hover:border-[#3546CA]/40"
                      >
                        <p className="truncate font-semibold text-[#111027]">{contest.title}</p>
                        <p className="mt-1 text-xs text-[#4B4A63]">
                          {contest.code} • {contest.status}
                        </p>
                      </Link>
                    ))
                  ))}
                {activeTab === "labs" &&
                  (courseItems.filter((c) => c.totalLabs > 0).length === 0 ? (
                    <p className="col-span-full py-6 text-center text-sm text-[#4B4A63]">
                      No coding labs added to courses yet.
                    </p>
                  ) : (
                    courseItems
                      .filter((c) => c.totalLabs > 0)
                      .slice(0, 6)
                      .map((course) => (
                        <Link
                          key={course.id}
                          href={`${INSTITUTE_COURSES_PATH}/${encodeURIComponent(course.slug)}?tab=labs`}
                          className="rounded-xl border border-[#EEEDF5] bg-[#F9F9FC] p-4 transition-colors hover:border-[#3546CA]/40"
                        >
                          <p className="truncate font-semibold text-[#111027]">{course.title}</p>
                          <p className="mt-1 text-xs text-[#4B4A63]">
                            {course.totalLabs} {course.totalLabs === 1 ? "coding lab" : "coding labs"}
                          </p>
                        </Link>
                      ))
                  ))}
                {activeTab === "problems" &&
                  (problemBank.length === 0 ? (
                    <p className="col-span-full py-6 text-center text-sm text-[#4B4A63]">
                      No coding problems in the problem bank yet.
                    </p>
                  ) : (
                    problemBank.slice(0, 6).map((problem) => (
                      <Link
                        key={problem.id}
                        href={`${INSTITUTE_CONTESTS_PATH}/new`}
                        className="rounded-xl border border-[#EEEDF5] bg-[#F9F9FC] p-4 transition-colors hover:border-[#3546CA]/40"
                      >
                        <p className="truncate font-semibold text-[#111027]">{problem.title}</p>
                        <p className="mt-1 text-xs text-[#4B4A63]">
                          {problem.code} • {problem.difficulty} • {problem.points} pts
                        </p>
                      </Link>
                    ))
                  ))}
              </div>
            </section>
          )}
        </div>

        {/* Right Column */}
        <Dialog
          open={Boolean(coursePickerTarget)}
          onOpenChange={(open) => !open && setCoursePickerTarget(null)}
        >
          <DialogContent className="sm:max-w-md">
            <DialogHeader>
              <DialogTitle>
                {coursePickerTarget === "lab" ? "Select Course for New Lab" : "Select Course for New Assignment"}
              </DialogTitle>
              <DialogDescription>
                Choose which course this {coursePickerTarget === "lab" ? "coding lab" : "assignment"} belongs to.
              </DialogDescription>
            </DialogHeader>
            <div className="flex max-h-72 flex-col gap-2 overflow-y-auto py-1">
              {courseItems.length === 0 ? (
                <p className="py-4 text-center text-sm text-muted-foreground">
                  No courses available yet. Create a course first.
                </p>
              ) : (
                courseItems.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => {
                      const target = coursePickerTarget === "lab" ? "labs/new" : "assignments/new";
                      setCoursePickerTarget(null);
                      router.push(`${INSTITUTE_COURSES_PATH}/${encodeURIComponent(c.slug)}/${target}`);
                    }}
                    className="flex items-center justify-between rounded-xl border border-border bg-muted/30 px-3.5 py-2.5 text-left text-sm font-semibold text-foreground transition-colors hover:border-brand/40 hover:bg-brand-tint/40 cursor-pointer"
                  >
                    <span className="truncate">{c.title}</span>
                    <span className="ml-2 shrink-0 text-xs font-normal text-muted-foreground">
                      {c.courseCode}
                    </span>
                  </button>
                ))
              )}
            </div>
          </DialogContent>
        </Dialog>
        <div className="flex flex-col gap-5">
          <CampusLicenseCard allocatedSeats={totalStudents} />
          <RecentActivityCard items={recentActivities} />
        </div>
      </div>
    </div>
  );
}
