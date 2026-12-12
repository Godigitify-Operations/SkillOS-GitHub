"use client";

import { useMemo, useState } from "react";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { QueryErrorState } from "@/components/shared/query-error-state";
import { DotPill } from "@/components/shared/status-pill";
import {
  useMyNotificationPreferences,
  useUpdateNotificationPreferencesMutation,
} from "@/features/account/data/queries";
import { getErrorMessage } from "@/services/errors";
import { SECTION_CARD, SettingsSectionSkeleton } from "./settings-parts";

interface RowChannelState {
  enableInApp: boolean;
  enableEmail: boolean;
}

const CHANNELS = [
  { key: "enableInApp", label: "In-app", spoken: "in-app" },
  { key: "enableEmail", label: "Email", spoken: "by email" },
] as const;

export function NotificationsSection() {
  const { data, isPending, isError, error, refetch } = useMyNotificationPreferences();
  const updateMutation = useUpdateNotificationPreferencesMutation();
  const [overrides, setOverrides] = useState<Record<string, RowChannelState>>({});

  const rows = useMemo(() => data?.items ?? [], [data]);

  const serverMap = useMemo(() => {
    const map: Record<string, RowChannelState> = {};
    for (const item of rows) {
      map[item.key] = {
        enableInApp: item.enableInApp,
        enableEmail: item.enableEmail,
      };
    }
    return map;
  }, [rows]);

  const getRowState = (key: string): RowChannelState =>
    overrides[key] ?? serverMap[key] ?? { enableInApp: true, enableEmail: true };

  const isDirty = rows.some((row) => {
    if (!row.isAvailable) return false;
    const current = getRowState(row.key);
    const saved = serverMap[row.key];
    return current.enableInApp !== saved.enableInApp || current.enableEmail !== saved.enableEmail;
  });

  const handleToggle = (key: string, channel: keyof RowChannelState, checked: boolean) => {
    const current = getRowState(key);
    const next: RowChannelState = { ...current, [channel]: checked };
    const saved = serverMap[key];

    setOverrides((prev) => {
      const updated = { ...prev };
      if (saved && next.enableInApp === saved.enableInApp && next.enableEmail === saved.enableEmail) {
        delete updated[key];
      } else {
        updated[key] = next;
      }
      return updated;
    });
  };

  const handleSave = async () => {
    const availableRows = rows.filter((row) => row.isAvailable);
    if (availableRows.length === 0) return;

    try {
      await updateMutation.mutateAsync({
        items: availableRows.map((row) => ({
          key: row.key,
          ...getRowState(row.key),
        })),
      });
      setOverrides({});
      toast.success("Notification preferences saved");
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  if (isPending) {
    return <SettingsSectionSkeleton variant="notifications" />;
  }

  if (isError) {
    return (
      <QueryErrorState
        what="your notification preferences"
        description={getErrorMessage(error)}
        onRetry={() => void refetch()}
      />
    );
  }

  return (
    <Card className={SECTION_CARD}>
      <CardHeader>
        <CardTitle>Notifications</CardTitle>
        <CardDescription>
          Choose where each kind of update reaches you. Account and security emails always send.
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-5">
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
            {rows.map((row) => {
              const state = getRowState(row.key);
              const title = row.title ?? row.key;
              return (
                <TableRow key={row.key}>
                  <TableCell className="whitespace-normal">
                    <div className="font-semibold text-foreground">{title}</div>
                    {row.hint ? <div className="text-xs text-muted-foreground">{row.hint}</div> : null}
                  </TableCell>
                  {CHANNELS.map((c) => {
                    const checked = state[c.key];
                    return (
                      <TableCell key={c.key} className="text-center">
                        {row.isAvailable ? (
                          <Checkbox
                            checked={checked}
                            disabled={updateMutation.isPending}
                            onCheckedChange={(value) => handleToggle(row.key, c.key, value === true)}
                            aria-label={`${title} ${c.spoken}`}
                            className="mx-auto"
                          />
                        ) : (
                          <DotPill tone="neutral" label="Soon" dot={false} />
                        )}
                      </TableCell>
                    );
                  })}
                  <TableCell className="text-center">
                    <DotPill tone="neutral" label="Soon" dot={false} />
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>

        <div className="flex flex-wrap items-center justify-end gap-2 border-t border-slate-100 pt-4">
          <Button
            type="button"
            variant="outline"
            className="h-10 rounded-lg px-5 text-sm"
            disabled={!isDirty || updateMutation.isPending}
            onClick={() => setOverrides({})}
          >
            Cancel
          </Button>
          <Button
            type="button"
            className="h-10 rounded-lg px-5 text-sm"
            disabled={!isDirty || updateMutation.isPending}
            onClick={handleSave}
          >
            {updateMutation.isPending ? <Loader2 className="size-4 animate-spin" /> : "Save changes"}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
