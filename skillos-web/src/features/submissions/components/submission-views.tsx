import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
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
import {
  AiResult,
  CourseBadge,
  DueText,
  KindIcon,
  courseBadgeLabel,
  kindLabel,
} from "./submission-parts";
import { COURSES_PATH, studentSubmissionPath } from "@/lib/routes";

interface ViewProps {
  items: SubmissionItem[];
  courses: Map<string, SubmissionCourse>;
  now: Date;
}

/** The item's action as a link-styled button: filled when it is the next thing to do. */
function ItemAction({
  item,
  now,
  compact,
  emphasizePrimary,
}: {
  item: SubmissionItem;
  now: Date;
  compact?: boolean;
  emphasizePrimary?: boolean;
}) {
  const action = primaryAction(item, now);
  const usePrimary = action.primary && (!compact || emphasizePrimary);
  return (
    <Button
      size={compact ? "sm" : "default"}
      variant={usePrimary ? "default" : "outline"}
      className={compact ? "shrink-0" : "w-full"}
      nativeButton={false}
      render={
        <Link
          href={
            item.kind === "contest"
              ? `${studentSubmissionPath(item.id)}?source=contest`
              : studentSubmissionPath(item.id)
          }
        />
      }
    >
      {action.label}
      <span className="sr-only">: {item.title}</span>
    </Button>
  );
}

// ---------------------------------------------------------------------------------------------
// Board
// ---------------------------------------------------------------------------------------------

function BoardCard({
  item,
  course,
  now,
}: {
  item: SubmissionItem;
  course?: SubmissionCourse;
  now: Date;
}) {
  const hasTests =
    item.testsTotal != null && item.testsTotal > 0 && item.testsPassed != null;

  return (
    <Card
      size="sm"
      className="gap-2.5 rounded-xl border border-border/80 bg-card p-3 shadow-2xs transition-shadow hover:shadow-xs"
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2">
          <KindIcon kind={item.kind} />
          <span className="truncate font-mono text-[11px] font-semibold text-muted-foreground">
            {item.code}
          </span>
        </div>
        {course && (
          <span className="flex shrink-0 items-center gap-1.5 rounded-md bg-muted/60 px-2 py-0.5 text-[11px] font-semibold text-muted-foreground">
            <span
              className="size-1.5 rounded-full"
              style={{ background: course.color }}
              aria-hidden="true"
            />
            {course.code}
          </span>
        )}
      </div>

      <div className="space-y-1">
        <div className="text-sm leading-snug font-semibold text-foreground">{item.title}</div>
        <DueText {...dueLine(item, now)} />
      </div>

      {hasTests && (
        <div className="flex items-center gap-2 rounded-lg bg-muted/40 px-2.5 py-1.5">
          <ProgressBar
            value={(item.testsPassed! / item.testsTotal!) * 100}
            color={item.status === "todo" ? "#D97706" : "#16A34A"}
            label="Tests passed"
          />
          <span className="shrink-0 text-[11px] font-semibold tabular-nums text-muted-foreground">
            Tests {item.testsPassed}/{item.testsTotal}
          </span>
        </div>
      )}

      {item.ai && (
        <div className="flex items-center">
          <AiResult ai={item.ai} />
        </div>
      )}

      <div className="flex items-center justify-between gap-2 border-t border-border/60 pt-2">
        <div className="min-w-0 truncate text-[11px] text-muted-foreground">
          <span className="tabular-nums font-medium text-foreground/80">{item.points} pts</span>
          <span aria-hidden="true"> · </span>
          <span>{triesLabel(item)}</span>
        </div>
        <ItemAction item={item} now={now} compact emphasizePrimary />
      </div>
    </Card>
  );
}

export function SubmissionsBoard({ items, courses, now }: ViewProps) {
  return (
    <div className="grid grid-cols-1 items-start gap-3.5 md:grid-cols-2 xl:grid-cols-4">
      {STATUS_COLUMNS.map((col) => {
        const list = items.filter((i) => i.status === col.status).sort(compareByUrgency);
        return (
          <section
            key={col.status}
            aria-label={col.label}
            className="flex flex-col gap-2.5 rounded-xl border border-border/70 bg-muted/35 p-2.5"
          >
            <div className="flex items-center justify-between px-1 py-0.5">
              <h3 className="m-0 flex items-center gap-2 text-xs font-bold tracking-wide text-foreground uppercase">
                <span
                  className="size-2 rounded-full"
                  style={{ background: col.dot }}
                  aria-hidden="true"
                />
                {col.label}
              </h3>
              <Badge
                variant="secondary"
                className="h-5 bg-card px-2 text-[11px] font-semibold tabular-nums"
              >
                {list.length}
              </Badge>
            </div>
            {list.map((item) => (
              <BoardCard
                key={item.id}
                item={item}
                course={courses.get(item.courseId)}
                now={now}
              />
            ))}
            {list.length === 0 && (
              <div className="rounded-lg border border-dashed border-border/80 bg-card/50 py-5 text-center text-xs text-muted-foreground">
                Nothing here
              </div>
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
          <Card key={course.id} className="rounded-xl pb-2">
            <CardHeader className="border-b py-3">
              <div className="flex items-center gap-3">
                <CourseBadge
                  label={courseBadgeLabel(course.code)}
                  color={course.color}
                  size="lg"
                />
                <div className="min-w-0">
                  <CardTitle className="truncate">{course.name}</CardTitle>
                  <CardDescription className="text-xs">
                    {course.code} · {course.instructor} · {list.length}{" "}
                    {list.length === 1 ? "item" : "items"}
                  </CardDescription>
                </div>
              </div>
              <CardAction>
                <Button
                  variant="link"
                  className="h-auto p-0 text-[13px] font-semibold"
                  nativeButton={false}
                  render={<Link href={COURSES_PATH} />}
                >
                  Open course
                </Button>
              </CardAction>
            </CardHeader>
            <CardContent className="divide-y divide-dashed divide-border/70">
              {list.map((item) => {
                const showHead = item.module !== lastModule;
                lastModule = item.module;
                return (
                  <div key={item.id} className="py-2.5 first:pt-2 last:pb-1">
                    {showHead && (
                      <div className="pb-1.5 text-[11px] font-bold tracking-wider text-muted-foreground uppercase">
                        {item.module}
                      </div>
                    )}
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="flex min-w-0 flex-[1_1_260px] items-center gap-3">
                        <KindIcon kind={item.kind} size="md" />
                        <div className="min-w-0">
                          <div className="truncate text-sm font-semibold text-foreground">
                            {item.title}
                          </div>
                          <div className="text-xs text-muted-foreground">
                            {kindLabel(item.kind)} · {item.code} · {item.points} pts ·{" "}
                            {triesLabel(item)}
                          </div>
                        </div>
                      </div>
                      <div className="flex shrink-0 items-center gap-2.5">
                        <DotPill
                          tone={STATUS_TONE[item.status]}
                          label={dueLine(item, now).text}
                          dot={false}
                        />
                        <ItemAction item={item} now={now} compact emphasizePrimary />
                      </div>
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

function bucketMeta(
  now: Date,
): { key: TimelineBucket; label: string; sub: string }[] {
  const week = startOfWeek(now);
  const sunday = new Date(week);
  sunday.setDate(week.getDate() + 6);
  const nextMonday = new Date(week);
  nextMonday.setDate(week.getDate() + 7);
  const nextSunday = new Date(week);
  nextSunday.setDate(week.getDate() + 13);
  return [
    { key: "overdue", label: "Overdue", sub: "Act now" },
    { key: "week", label: "This week", sub: formatRange(now, sunday) },
    { key: "next", label: "Next week", sub: formatRange(nextMonday, nextSunday) },
    {
      key: "later",
      label: "Later",
      sub: `After ${nextSunday.toLocaleDateString(undefined, { day: "numeric", month: "short" })}`,
    },
    { key: "past", label: "Submitted & graded", sub: "Most recent first" },
  ];
}

export function SubmissionsTimeline({ items, courses, now }: ViewProps) {
  const groups = bucketMeta(now)
    .map((meta) => ({
      ...meta,
      list: items
        .filter((i) => timelineBucket(i, now) === meta.key)
        .sort(compareByUrgency),
    }))
    .filter((g) => g.list.length > 0);

  return (
    <div className="flex flex-col gap-4">
      {groups.map((group) => (
        <section
          key={group.key}
          className="grid grid-cols-1 gap-3 md:grid-cols-[180px_1fr]"
          aria-label={group.label}
        >
          <div className="pt-1">
            <div className="flex items-center gap-2">
              <span className="text-sm font-bold text-foreground">{group.label}</span>
              <Badge variant="secondary" className="h-5 px-1.5 text-[11px] tabular-nums">
                {group.list.length}
              </Badge>
            </div>
            <div className="mt-0.5 text-xs text-muted-foreground">{group.sub}</div>
          </div>

          <div className="flex min-w-0 flex-col gap-2">
            {group.list.map((item) => {
              const course = courses.get(item.courseId);
              return (
                <Card
                  key={item.id}
                  size="sm"
                  className="flex-row flex-wrap items-center justify-between gap-3 rounded-xl px-3.5 py-2.5"
                >
                  <div className="flex min-w-0 flex-[1_1_260px] items-center gap-3">
                    <span
                      className="size-2.5 shrink-0 rounded-full"
                      style={{ background: course?.color ?? "#94A3B8" }}
                      aria-hidden="true"
                    />
                    <KindIcon kind={item.kind} size="sm" />
                    <div className="min-w-0">
                      <div className="truncate text-sm font-semibold text-foreground">
                        {item.title}
                      </div>
                      <div className="text-xs text-muted-foreground">
                        {item.code} · {course?.code} · {kindLabel(item.kind)} · {item.points}{" "}
                        pts · {triesLabel(item)}
                      </div>
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-2.5">
                    <DotPill
                      tone={STATUS_TONE[item.status]}
                      label={dueLine(item, now).text}
                      dot={false}
                    />
                    <ItemAction item={item} now={now} compact emphasizePrimary />
                  </div>
                </Card>
              );
            })}
          </div>
        </section>
      ))}
    </div>
  );
}
