"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { BookOpen, CalendarDays, Clock, Code2, Download, FileText, GraduationCap, PlayCircle } from "lucide-react";
import type { LearnerCourseResponse } from "@/services/learner-courses-api";
import { LessonPlayer } from "./lesson-player";
import type { CourseDetailsDto, LessonDto } from "@/services/courses-api";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { DotPill } from "@/components/shared/status-pill";
import { ProgressRing } from "@/components/shared/progress-ring";
import { QueryErrorState } from "@/components/shared/query-error-state";
import { SkeletonScreen } from "@/components/shared/skeleton-screen";
import { StatTile } from "@/components/shared/stat-tile";
import { getInitials } from "@/lib/initials";
import { COURSES_PATH } from "@/lib/routes";
import type { CourseLearning } from "../data/types";
import { useCourseLearningQuery } from "../hooks/use-course-learning";
import { courseLessonTotals, gradeSummary, sortedLessons, sortedModules, upcomingItems } from "../utils/course-learning";
import { CurriculumTab } from "./curriculum-tab";
import { AnnouncementsTab, AssignmentsTab, GradesTab, LabsTab, ResourcesTab } from "./course-work-tabs";
import { DeadlinesCard, InstructorCard, StudyBuddyCard, UpNextCard } from "./course-rail";

type TabKey = "curriculum" | "labs" | "assignments" | "resources" | "grades" | "announcements";

function Meta({ icon: Icon, children }: { icon: typeof Clock; children: React.ReactNode }) {
  return (
    <span className="flex items-center gap-1.5">
      <Icon className="size-4" aria-hidden="true" />
      {children}
    </span>
  );
}

function Hero({ course, learning, onPlay }: { course: CourseDetailsDto; learning: CourseLearning | undefined; onPlay: (lesson: LessonDto) => void }) {
  const modules = sortedModules(course.modules);
  const totals = learning ? courseLessonTotals(modules, learning) : null;
  const resumeLesson = learning?.resume
    ? modules.flatMap(sortedLessons).find((l) => l.id === learning.resume?.lessonId)
    : undefined;
  const labs = learning?.items.filter((i) => i.kind === "lab").length ?? 0;
  const assignments = learning?.items.filter((i) => i.kind === "assignment").length ?? 0;

  return (
    <Card className="flex-row flex-wrap items-center gap-6 rounded-2xl p-6">
      <div className="flex min-w-0 flex-[999_1_460px] flex-col gap-3.5">
        <div className="flex flex-wrap gap-2">
          {course.courseCode && <DotPill tone="info" label={course.courseCode} dot={false} className="font-semibold" />}
          {(course.programmeName ?? course.category) && (
            <DotPill tone="neutral" label={course.programmeName ?? course.category} dot={false} className="font-semibold" />
          )}
          {course.semester != null && <DotPill tone="neutral" label={`Semester ${course.semester}`} dot={false} className="font-semibold" />}
          {course.credits != null && <DotPill tone="neutral" label={`${course.credits} credits`} dot={false} className="font-semibold" />}
          {course.difficultyLevel && <DotPill tone="warning" label={course.difficultyLevel} dot={false} className="font-semibold" />}
        </div>
        <h1 className="m-0 text-[28px] leading-9 font-extrabold tracking-tight text-slate-900">{course.title}</h1>
        {course.subtitle && <p className="m-0 max-w-[720px] text-sm leading-[22px] text-slate-600">{course.subtitle}</p>}
        {course.instructor && (
          <div className="flex items-center gap-3">
            <Avatar className="size-9">
              {course.instructor.avatarUrl && <AvatarImage src={course.instructor.avatarUrl} alt="" />}
              <AvatarFallback className="bg-orange-100 text-xs font-bold text-orange-800">
                {getInitials(course.instructor.name)}
              </AvatarFallback>
            </Avatar>
            <div className="text-[13px]">
              <div className="font-bold text-slate-900">{course.instructor.name}</div>
              <div className="text-slate-500">
                Lead instructor{learning?.coInstructor && ` · with ${learning.coInstructor}`}
              </div>
            </div>
          </div>
        )}
        <div className="flex flex-wrap gap-x-[18px] gap-y-2 text-[13px] text-slate-600">
          {course.durationWeeks > 0 && <Meta icon={CalendarDays}>{course.durationWeeks} weeks</Meta>}
          {course.totalHours > 0 && <Meta icon={Clock}>{course.totalHours} hours</Meta>}
          <Meta icon={BookOpen}>
            {modules.length} modules · {course.totalLessons || totals?.total || 0} lessons
          </Meta>
          {labs > 0 && <Meta icon={Code2}>{labs} labs</Meta>}
          {assignments > 0 && <Meta icon={FileText}>{assignments} assignments</Meta>}
          {learning && learning.resources.length > 0 && <Meta icon={Download}>{learning.resources.length} resources</Meta>}
        </div>
      </div>

      {totals && (
        <div className="flex flex-[1_1_260px] items-center gap-5 rounded-2xl border border-[#E8EDFF] bg-[#F6F9FE] p-5">
          <ProgressRing
            value={totals.pct}
            size={96}
            strokeWidth={8}
            color="var(--color-primary)"
            trackColor="#E2E8F0"
            label="Course progress"
            className="size-24"
          >
            <span className="text-xl font-extrabold text-slate-900">{totals.pct}%</span>
            <span className="text-[10px] text-slate-500">complete</span>
          </ProgressRing>
          <div className="flex min-w-0 flex-col gap-2.5">
            {resumeLesson ? (
              <>
                <div className="text-xs text-slate-500">Pick up where you left off</div>
                <div className="text-sm leading-5 font-bold text-slate-900">
                  Lesson {resumeLesson.lessonNumber} · {resumeLesson.title}
                </div>
                <Button size="lg" className="h-11 text-sm" onClick={() => onPlay(resumeLesson)}>
                  <PlayCircle aria-hidden="true" />
                  Resume at {learning?.resume?.position}
                </Button>
              </>
            ) : (
              <div className="text-sm font-bold text-slate-900">
                {totals.pct === 100 ? "You've watched every lesson." : totals.total > 0 ? "Choose a lesson below to start learning." : "Lessons will appear here once published."}
              </div>
            )}
          </div>
        </div>
      )}
    </Card>
  );
}

function Stats({ course, learning }: { course: CourseDetailsDto; learning: CourseLearning }) {
  const totals = courseLessonTotals(course.modules, learning);
  const labs = learning.items.filter((i) => i.kind === "lab");
  const passedLabs = labs.filter((i) => i.status === "graded").length;
  const awaitingLabs = labs.filter((i) => i.status === "awaiting").length;
  const assignments = learning.items.filter((i) => i.kind === "assignment");
  const submittedAsg = assignments.filter((i) => i.status === "graded" || i.status === "awaiting").length;
  const dueSoonAsg = assignments.filter((i) => i.status === "todo" && i.dueAt).length;
  const overallPct = gradeSummary(learning.items).overallPct;

  return (
    <section aria-label="Your progress" className="grid grid-cols-[repeat(auto-fit,minmax(200px,1fr))] gap-4">
      <StatTile icon={PlayCircle} tone="info" value={`${totals.watched} / ${totals.total}`} label="Lessons completed" />
      <StatTile
        icon={Code2}
        tone="accent"
        value={`${passedLabs} / ${labs.length}`}
        label={`Labs passed${awaitingLabs > 0 ? ` · ${awaitingLabs} awaiting grade` : ""}`}
      />
      <StatTile
        icon={FileText}
        tone="warning"
        value={`${submittedAsg} / ${assignments.length}`}
        label={`Assignments submitted${dueSoonAsg > 0 ? ` · ${dueSoonAsg} due soon` : ""}`}
      />
      <StatTile
        icon={GraduationCap}
        tone="positive"
        value={overallPct != null ? `${overallPct}%` : "—"}
        label="Current score · graded work"
      />
    </section>
  );
}

function BodySkeleton() {
  return (
    <SkeletonScreen label="Loading your progress" className="flex flex-col gap-4">
      <div className="grid grid-cols-[repeat(auto-fit,minmax(200px,1fr))] gap-4">
        {Array.from({ length: 4 }, (_, i) => (
          <Skeleton key={i} className="h-[82px] rounded-2xl" />
        ))}
      </div>
      <Skeleton className="h-12 rounded-2xl" />
      <Skeleton className="h-64 rounded-2xl" />
    </SkeletonScreen>
  );
}

export function CourseLearningPage({ course, initial }: { course: CourseDetailsDto; initial?: LearnerCourseResponse }) {
  const [playing, setPlaying] = useState<LessonDto | null>(null);
  const { data: learning, isPending, isError, isRefetching, refetch } = useCourseLearningQuery(course, initial);
  const [tab, setTab] = useState<TabKey>("curriculum");
  const modules = useMemo(() => sortedModules(course.modules), [course.modules]);
  const upcoming = useMemo(() => (learning ? upcomingItems(learning.items) : []), [learning]);

  const tabs: { key: TabKey; label: string; count: string }[] = learning
    ? [
      { key: "curriculum", label: "Curriculum", count: String(modules.length) },
      { key: "labs", label: "Labs", count: String(learning.items.filter((i) => i.kind === "lab").length) },
      { key: "assignments", label: "Assignments", count: String(learning.items.filter((i) => i.kind === "assignment").length) },
      { key: "resources", label: "Resources", count: String(learning.resources.length) },
      {
        key: "grades",
        label: "Grades",
        count: (() => {
          const pct = gradeSummary(learning.items).overallPct;
          return pct == null ? "—" : `${pct}%`;
        })(),
      },
      { key: "announcements", label: "Announcements", count: String(learning.announcements.length) },
    ]
    : [];

  return (
    <div className="flex flex-col gap-[22px] pb-12">
      <Breadcrumb>
        <BreadcrumbList className="text-[13px]">
          <BreadcrumbItem>
            <BreadcrumbLink render={<Link href={COURSES_PATH} />}>Courses</BreadcrumbLink>
          </BreadcrumbItem>
          {course.semester != null && (
            <>
              <BreadcrumbSeparator />
              <BreadcrumbItem>
                <BreadcrumbLink render={<Link href={COURSES_PATH} />}>Semester {course.semester}</BreadcrumbLink>
              </BreadcrumbItem>
            </>
          )}
          <BreadcrumbSeparator />
          <BreadcrumbItem>
            <BreadcrumbPage className="font-semibold">{course.title}</BreadcrumbPage>
          </BreadcrumbItem>
        </BreadcrumbList>
      </Breadcrumb>

      <Hero course={course} learning={learning} onPlay={setPlaying} />
      {playing && learning && <LessonPlayer key={playing.id} lesson={playing} slug={course.slug} position={learning.positions?.[playing.id] ?? 0} onClose={() => setPlaying(null)} />}

      {isPending ? (
        <BodySkeleton />
      ) : isError || !learning ? (
        <QueryErrorState what="your progress in this course" onRetry={() => refetch()} isRetrying={isRefetching} />
      ) : (
        <>
          <Stats course={course} learning={learning} />

          <div className="flex flex-wrap items-start gap-6">
            <Tabs
              value={tab}
              onValueChange={(value) => setTab(value as TabKey)}
              className="min-w-0 flex-[999_1_560px] gap-4"
            >
              <TabsList
                aria-label="Course sections"
                className="flex h-auto w-full flex-wrap items-center justify-start gap-1 rounded-[14px] border border-slate-200 bg-white p-1.5 group-data-horizontal/tabs:h-auto"
              >
                {tabs.map((t) => (
                  <TabsTrigger
                    key={t.key}
                    value={t.key}
                    className="group/tab h-10 shrink-0 flex-none gap-2 rounded-[10px] border-0 bg-transparent px-3.5 py-0 text-[13px] font-medium whitespace-nowrap text-slate-600 shadow-none transition-colors after:hidden hover:bg-slate-50 hover:text-slate-900 data-active:bg-[#364DD2] data-active:font-semibold data-active:text-white data-active:shadow-none"
                  >
                    <span>{t.label}</span>
                    <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-medium tabular-nums text-slate-600 group-data-active/tab:bg-white/20 group-data-active/tab:text-white">
                      {t.count}
                    </span>
                  </TabsTrigger>
                ))}
              </TabsList>
              <TabsContent value="curriculum">
                <CurriculumTab modules={modules} learning={learning} onPlay={setPlaying} />
              </TabsContent>
              <TabsContent value="labs">
                <LabsTab items={learning.items} />
              </TabsContent>
              <TabsContent value="assignments">
                <AssignmentsTab items={learning.items} />
              </TabsContent>
              <TabsContent value="resources">
                <ResourcesTab resources={learning.resources} modules={modules} />
              </TabsContent>
              <TabsContent value="grades">
                <GradesTab items={learning.items} />
              </TabsContent>
              <TabsContent value="announcements">
                <AnnouncementsTab announcements={learning.announcements} />
              </TabsContent>
            </Tabs>

            <aside aria-label="Course tools" className="flex max-w-[380px] flex-[1_1_300px] flex-col gap-4">
              <UpNextCard item={upcoming[0]} />
              <DeadlinesCard items={upcoming} />
              <StudyBuddyCard />
              {course.instructor && <InstructorCard instructor={course.instructor} officeHours={learning.officeHours} />}
            </aside>
          </div>
        </>
      )}
    </div>
  );
}
