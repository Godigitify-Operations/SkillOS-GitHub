import { Checkbox } from "@/components/ui/checkbox";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { DotPill } from "@/components/shared/status-pill";
import { SECTION_CARD } from "./settings-parts";

const ROWS: { title: string; hint: string }[] = [
  { title: "Deadline reminders", hint: "48 and 4 hours before a lab or assignment is due" },
  { title: "Grades and feedback", hint: "When an instructor releases a grade" },
  { title: "Course announcements", hint: "Posts from your instructors" },
  { title: "Contests", hint: "New contests and start reminders" },
  { title: "Weekly AI insights", hint: "A Monday summary of your progress and patterns" },
];

const CHANNELS = [
  { key: "in-app", label: "In-app", spoken: "in-app" },
  { key: "email", label: "Email", spoken: "by email" },
] as const;

/**
 * Read-only for now. `UserNotificationPreference` exists in the database, but no endpoint reads or
 * writes it, so with no row every update goes to every live channel — in-app and email. The table
 * shows exactly that, with the checkboxes locked, rather than switches that would not be saved.
 */
export function NotificationsSection() {
  return (
    <Card className={SECTION_CARD}>
      <CardHeader>
        <CardTitle>Notifications</CardTitle>
        <CardDescription>
          Choose where each kind of update reaches you. Account and security emails always send.
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <div className="rounded-xl bg-secondary px-4 py-3 text-[13px] leading-5 text-secondary-foreground">
          Choosing channels is coming soon. Until then, every update reaches you in-app and by email.
        </div>
        <Table className="min-w-[520px]">
          <TableHeader>
            <TableRow>
              <TableHead className="w-[52%]">Update</TableHead>
              {CHANNELS.map((c) => (
                <TableHead key={c.key} className="text-center">
                  {c.label}
                </TableHead>
              ))}
              <TableHead className="text-center">SMS</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {ROWS.map((row) => (
              <TableRow key={row.title}>
                <TableCell className="whitespace-normal">
                  <div className="font-semibold text-foreground">{row.title}</div>
                  <div className="text-xs text-muted-foreground">{row.hint}</div>
                </TableCell>
                {CHANNELS.map((c) => (
                  <TableCell key={c.key} className="text-center">
                    <Checkbox checked disabled aria-label={`${row.title} ${c.spoken} (on)`} className="mx-auto" />
                  </TableCell>
                ))}
                <TableCell className="text-center">
                  <DotPill tone="neutral" label="Soon" dot={false} />
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
}
