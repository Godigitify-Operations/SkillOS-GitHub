import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { DotPill } from "@/components/shared/status-pill";
import { ProgressBar } from "@/components/shared/progress-bar";
import type { SubmissionCourse, SubmissionItem } from "../data/types";
import {
  STATUS_COLUMNS,
  STATUS_TONE,
  compareByUrgency,
  dueLine,
  formatRange,
  primaryAction,
  startOfWeek,
  timelineBucket,
  triesLabel,
  type TimelineBucket,
} from "../utils/submission-format";
import { AiResult, CourseBadge, DueText, KindIcon, courseBadgeLabel, kindLabel } from "./submission-parts";
import { COURSES_PATH, studentSubmissionPath } from "@/lib/routes";

interface ViewProps {
  items: SubmissionItem[];
  courses: Map<string, SubmissionCourse>;
  now: Date;
}

/** The item's action as a link-styled button: filled when it is the next thing to do. */
function ItemAction({ item, now, compact }: { item: SubmissionItem; now: Date; compact?: boolean }) {
  const action = primaryAction(item, now);
  return (
    <Button
      size="lg"
      variant={!compact && action.primary ? "default" : "outline"}
      className={compact ? undefined : "w-full"}
      nativeButton={false}
      render={<Link href={studentSubmissionPath(item.id)} />}
    >
      {action.label}
      <span className="sr-only">: {item.title}</span>
    </Button>
  );
}

// ---------------------------------------------------------------------------------------------
// Board
// ---------------------------------------------------------------------------------------------

function BoardCard({ item, course, now }: { item: SubmissionItem; course?: SubmissionCourse; now: Date }) {
  const hasTests = item.testsTotal != null && item.testsTotal > 0 && item.testsPassed != null;

  return (
    <Card size="sm" className="gap-2.5 px-3.5">
      <div className="flex items-center gap-2">
        <KindIcon kind={item.kind} />
        <span className="text-[11px] font-bold text-muted-foreground">{item.code}</span>
        <span className="flex-1" />
        {course && (
          <span className="flex items-center gap-[5px] text-[11px] font-semibold text-muted-foreground">
            <span className="size-2 rounded-full" style={{ background: course.color }} aria-hidden="true" />
            {course.code}
          </span>
        )}
      </div>
      <div className="text-sm leading-5 font-bold text-foreground">{item.title}</div>
      <DueText {...dueLine(item, now)} />
      {hasTests && (
        <div className="flex items-center gap-2">
          <ProgressBar
            value={(item.testsPassed! / item.testsTotal!) * 100}
            color={item.status === "todo" ? "#D97706" : "#16A34A"}
            label="Tests passed"
          />
          <span className="text-[11px] font-semibold text-muted-foreground">
            Tests {item.testsPassed}/{item.testsTotal}
          </span>
        </div>
      )}
      <div className="flex flex-wrap items-center gap-2 text-[11px] text-muted-foreground">
        <span>{item.points} pts</span>
        <span aria-hidden="true">·</span>
        <span>{triesLabel(item)}</span>
        <AiResult ai={item.ai} />
      </div>
      <ItemAction item={item} now={now} />
    </Card>
  );
}

export function SubmissionsBoard({ items, courses, now }: ViewProps) {
  return (
    <div className="grid grid-cols-[repeat(auto-fit,minmax(240px,1fr))] items-start gap-4">
      {STATUS_COLUMNS.map((col) => {
        const list = items.filter((i) => i.status === col.status).sort(compareByUrgency);
        return (
          <section key={col.status} aria-label={col.label} className="flex flex-col gap-2.5 rounded-2xl bg-[#EEF2FA] p-3">
            <div className="flex items-center justify-between px-1 pt-1 pb-0.5">
              <h3 className="m-0 flex items-center gap-2 text-sm font-bold text-foreground">
                <span className="size-2 rounded-full" style={{ background: col.dot }} aria-hidden="true" />
                {col.label}
              </h3>
              <DotPill tone="neutral" label={list.length} dot={false} className="bg-card" />
            </div>
            {list.map((item) => (
              <BoardCard key={item.id} item={item} course={courses.get(item.courseId)} now={now} />
            ))}
            {list.length === 0 && <div className="py-4 text-center text-xs text-muted-foreground">Nothing here</div>}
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
          <Card key={course.id} className="rounded-2xl pb-3">
            <CardHeader className="border-b">
              <div className="flex items-center gap-3">
                <CourseBadge label={courseBadgeLabel(course.code)} color={course.color} size="lg" />
                <div>
                  <CardTitle>{course.name}</CardTitle>
                  <CardDescription className="text-xs">
                    {course.instructor} · {list.length} {list.length === 1 ? "item" : "items"}
                  </CardDescription>
                </div>
              </div>
              <CardAction>
                <Button variant="link" className="h-auto p-0 text-[13px] font-semibold" nativeButton={false} render={<Link href={COURSES_PATH} />}>
                  Open course
                </Button>
              </CardAction>
            </CardHeader>
            <CardContent>
              {list.map((item) => {
                const showHead = item.module !== lastModule;
                lastModule = item.module;
                return (
                  <div key={item.id}>
                    {showHead && (
                      <div className="pt-3 pb-1 text-[11px] font-bold tracking-[0.3px] text-muted-foreground uppercase">
                        {item.module}
                      </div>
                    )}
                    <div className="flex flex-wrap items-center gap-3 border-b border-dashed py-2.5">
                      <KindIcon kind={item.kind} size="md" />
                      <div className="min-w-0 flex-[1_1_220px]">
                        <div className="text-sm font-semibold text-foreground">{item.title}</div>
                        <div className="text-xs text-muted-foreground">
                          {item.code} · {item.points} pts · {triesLabel(item)}
                        </div>
                      </div>
                      <DotPill tone={STATUS_TONE[item.status]} label={dueLine(item, now).text} dot={false} />
                      <ItemAction item={item} now={now} compact />
                    </div>
                  </div>
                );
              })}
            </CardContent>
          </Card>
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
            <div className="text-sm font-extrabold text-foreground">{group.label}</div>
            <div className="text-xs text-muted-foreground">{group.sub}</div>
          </div>
          <div className="flex min-w-0 flex-[1_1_520px] flex-col gap-2">
            {group.list.map((item) => {
              const course = courses.get(item.courseId);
              return (
                <Card key={item.id} size="sm" className="flex-row flex-wrap items-center gap-3 px-3.5">
                  <span
                    className="size-2.5 shrink-0 rounded-full"
                    style={{ background: course?.color ?? "#94A3B8" }}
                    aria-hidden="true"
                  />
                  <div className="min-w-0 flex-[1_1_220px]">
                    <div className="text-sm font-semibold text-foreground">{item.title}</div>
                    <div className="text-xs text-muted-foreground">
                      {item.code} · {course?.code} · {kindLabel(item.kind)} · {item.points} pts
                    </div>
                  </div>
                  <span className="text-xs font-bold text-foreground">{dueLine(item, now).text}</span>
                  <ItemAction item={item} now={now} compact />
                </Card>
              );
            })}
          </div>
        </section>
      ))}
    </div>
  );
}
