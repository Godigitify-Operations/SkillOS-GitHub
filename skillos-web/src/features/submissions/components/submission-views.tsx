import Link from "next/link";
import type { SubmissionCourse, SubmissionItem } from "../data/types";
import {
  STATUS_COLUMNS,
  STATUS_PILL,
  compareByUrgency,
  dueLine,
  formatRange,
  primaryAction,
  startOfWeek,
  timelineBucket,
  triesLabel,
  type TimelineBucket,
} from "../utils/submission-format";
import {
  ActionLink,
  AiBadge,
  CourseBadge,
  DueText,
  KindIcon,
  Panel,
  ProgressBar,
  courseBadgeLabel,
  kindLabel,
} from "./submission-parts";
import { COURSES_PATH, studentSubmissionPath } from "@/lib/routes";

interface ViewProps {
  items: SubmissionItem[];
  courses: Map<string, SubmissionCourse>;
  now: Date;
}

// ---------------------------------------------------------------------------------------------
// Board
// ---------------------------------------------------------------------------------------------

function BoardCard({ item, course, now }: { item: SubmissionItem; course?: SubmissionCourse; now: Date }) {
  const due = dueLine(item, now);
  const action = primaryAction(item, now);
  const hasTests = item.testsTotal != null && item.testsTotal > 0 && item.testsPassed != null;
  const testsPct = hasTests ? (item.testsPassed! / item.testsTotal!) * 100 : 0;
  const barColor = item.status === "todo" ? "#D97706" : "#16A34A";

  return (
    <Panel as="article" className="flex flex-col gap-2.5 rounded-[14px] p-3.5">
      <div className="flex items-center gap-2">
        <KindIcon kind={item.kind} />
        <span className="text-[11px] font-bold text-slate-600">{item.code}</span>
        <span className="flex-1" />
        {course && (
          <span className="flex items-center gap-[5px] text-[11px] font-semibold text-slate-600">
            <span className="size-2 rounded-full" style={{ background: course.color }} aria-hidden="true" />
            {course.code}
          </span>
        )}
      </div>
      <div className="text-sm leading-5 font-bold text-slate-900">{item.title}</div>
      <DueText {...due} />
      {hasTests && (
        <div className="flex items-center gap-2">
          <ProgressBar pct={testsPct} color={barColor} label="Tests passed" />
          <span className="text-[11px] font-semibold text-slate-600">
            Tests {item.testsPassed}/{item.testsTotal}
          </span>
        </div>
      )}
      <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-500">
        <span>{item.points} pts</span>
        <span aria-hidden="true">·</span>
        <span>{triesLabel(item)}</span>
        <AiBadge ai={item.ai} />
      </div>
      <ActionLink href={studentSubmissionPath(item.id)} primary={action.primary}>
        {action.label}
        <span className="sr-only">: {item.title}</span>
      </ActionLink>
    </Panel>
  );
}

export function SubmissionsBoard({ items, courses, now }: ViewProps) {
  return (
    <div className="grid grid-cols-[repeat(auto-fit,minmax(240px,1fr))] items-start gap-4">
      {STATUS_COLUMNS.map((col) => {
        const list = items.filter((i) => i.status === col.status).sort(compareByUrgency);
        return (
          <section
            key={col.status}
            aria-label={col.label}
            className="flex flex-col gap-2.5 rounded-2xl bg-[#EEF2FA] p-3"
          >
            <div className="flex items-center justify-between px-1 pt-1 pb-0.5">
              <h3 className="m-0 flex items-center gap-2 text-sm font-bold text-slate-900">
                <span className="size-2 rounded-full" style={{ background: col.dot }} aria-hidden="true" />
                {col.label}
              </h3>
              <span className="rounded-full bg-white px-2 py-0.5 text-xs font-bold text-slate-600">
                {list.length}
              </span>
            </div>
            {list.map((item) => (
              <BoardCard key={item.id} item={item} course={courses.get(item.courseId)} now={now} />
            ))}
            {list.length === 0 && (
              <div className="py-4 text-center text-xs text-slate-500">Nothing here</div>
            )}
          </section>
        );
      })}
    </div>
  );
}

// ---------------------------------------------------------------------------------------------
// By course
// ---------------------------------------------------------------------------------------------

export function SubmissionsByCourse({ items, courses, now }: ViewProps) {
  const groups = [...courses.values()]
    .map((course) => ({
      course,
      list: items
        .filter((i) => i.courseId === course.id)
        .sort((a, b) => a.module.localeCompare(b.module) || compareByUrgency(a, b)),
    }))
    .filter((g) => g.list.length > 0);

  return (
    <div className="flex flex-col gap-3.5">
      {groups.map(({ course, list }) => {
        let lastModule = "";
        return (
          <Panel key={course.id} className="overflow-hidden">
            <div className="flex items-center gap-3 border-b border-[#EEF0F5] px-[18px] py-4">
              <CourseBadge label={courseBadgeLabel(course.code)} color={course.color} size="lg" />
              <div className="flex-1">
                <div className="text-[15px] font-bold text-slate-900">{course.name}</div>
                <div className="text-xs text-slate-500">
                  {course.instructor} · {list.length} {list.length === 1 ? "item" : "items"}
                </div>
              </div>
              <Link href={COURSES_PATH} className="text-[13px] font-semibold text-portal-theme-blue hover:text-portal-theme-blue-hover">
                Open course
              </Link>
            </div>
            <div className="px-[18px] pt-1.5 pb-3">
              {list.map((item) => {
                const showHead = item.module !== lastModule;
                lastModule = item.module;
                const due = dueLine(item, now);
                const action = primaryAction(item, now);
                return (
                  <div key={item.id}>
                    {showHead && (
                      <div className="pt-3 pb-1 text-[11px] font-bold tracking-[0.3px] text-slate-500 uppercase">
                        {item.module}
                      </div>
                    )}
                    <div className="flex flex-wrap items-center gap-3 border-b border-dashed border-[#EEF0F5] py-2.5">
                      <KindIcon kind={item.kind} size="md" />
                      <div className="min-w-0 flex-[1_1_220px]">
                        <div className="text-sm font-semibold text-slate-900">{item.title}</div>
                        <div className="text-xs text-slate-500">
                          {item.code} · {item.points} pts · {triesLabel(item)}
                        </div>
                      </div>
                      <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${STATUS_PILL[item.status]}`}>
                        {due.text}
                      </span>
                      <ActionLink href={studentSubmissionPath(item.id)} primary={false} className="h-[34px]">
                        {action.label}
                        <span className="sr-only">: {item.title}</span>
                      </ActionLink>
                    </div>
                  </div>
                );
              })}
            </div>
          </Panel>
        );
      })}
    </div>
  );
}

// ---------------------------------------------------------------------------------------------
// Timeline
// ---------------------------------------------------------------------------------------------

function bucketMeta(now: Date): { key: TimelineBucket; label: string; sub: string }[] {
  const week = startOfWeek(now);
  const sunday = new Date(week);
  sunday.setDate(week.getDate() + 6);
  const nextMonday = new Date(week);
  nextMonday.setDate(week.getDate() + 7);
  const nextSunday = new Date(week);
  nextSunday.setDate(week.getDate() + 13);
  return [
    { key: "overdue", label: "Overdue", sub: "act now" },
    { key: "week", label: "This week", sub: formatRange(now, sunday) },
    { key: "next", label: "Next week", sub: formatRange(nextMonday, nextSunday) },
    { key: "later", label: "Later", sub: `after ${nextSunday.toLocaleDateString(undefined, { day: "numeric", month: "short" })}` },
    { key: "past", label: "Submitted & graded", sub: "most recent first" },
  ];
}

export function SubmissionsTimeline({ items, courses, now }: ViewProps) {
  const groups = bucketMeta(now)
    .map((meta) => ({
      ...meta,
      list: items.filter((i) => timelineBucket(i, now) === meta.key).sort(compareByUrgency),
    }))
    .filter((g) => g.list.length > 0);

  return (
    <div className="flex flex-col gap-[18px]">
      {groups.map((group) => (
        <section key={group.key} className="flex flex-wrap gap-4" aria-label={group.label}>
          <div className="flex-[0_0_150px]">
            <div className="text-sm font-extrabold text-slate-900">{group.label}</div>
            <div className="text-xs text-slate-500">{group.sub}</div>
          </div>
          <div className="flex min-w-0 flex-[1_1_520px] flex-col gap-2">
            {group.list.map((item) => {
              const course = courses.get(item.courseId);
              const due = dueLine(item, now);
              const action = primaryAction(item, now);
              return (
                <Panel
                  key={item.id}
                  as="div"
                  className="flex flex-wrap items-center gap-3 rounded-[14px] px-3.5 py-3"
                >
                  <span
                    className="size-2.5 shrink-0 rounded-full"
                    style={{ background: course?.color ?? "#94A3B8" }}
                    aria-hidden="true"
                  />
                  <div className="min-w-0 flex-[1_1_220px]">
                    <div className="text-sm font-semibold text-slate-900">{item.title}</div>
                    <div className="text-xs text-slate-500">
                      {item.code} · {course?.code} · {kindLabel(item.kind)} · {item.points} pts
                    </div>
                  </div>
                  <span className="text-xs font-bold text-slate-700">{due.text}</span>
                  <ActionLink href={studentSubmissionPath(item.id)} primary={false} className="h-[34px]">
                    {action.label}
                    <span className="sr-only">: {item.title}</span>
                  </ActionLink>
                </Panel>
              );
            })}
          </div>
        </section>
      ))}
    </div>
  );
}
