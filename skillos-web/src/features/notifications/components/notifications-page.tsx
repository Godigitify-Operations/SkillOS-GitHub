"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Bell, Check, Settings } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { SkeletonScreen } from "@/components/shared/skeleton-screen";
import { Skeleton } from "@/components/ui/skeleton";
import { QueryErrorState } from "@/components/shared/query-error-state";
import { STUDENT_SETTINGS_PATH } from "@/lib/routes";
import type { NotificationResponseDto } from "@/services/notifications-api";
import {
  useMarkAllNotificationsRead,
  useMarkNotificationRead,
  useMyNotifications,
} from "../hooks/use-notifications";
import type { NotificationCategory, NotificationItem } from "../types";

type TabKey = "all" | "unread";
type CategoryFilter = "all" | NotificationCategory;

const CATEGORY_LABEL: Record<NotificationCategory, string> = {
  courses: "Courses",
  contests: "Contests",
  achievements: "Achievements",
  system: "System",
};

const CATEGORIES: readonly NotificationCategory[] = [
  "courses",
  "contests",
  "achievements",
  "system",
];

const GROUP_ORDER: readonly NotificationItem["group"][] = [
  "Today",
  "Earlier this week",
  "Older",
];

function inferCategory(dto: NotificationResponseDto): NotificationCategory {
  const key = (dto.templateKey ?? dto.data?.category ?? "").toLowerCase();
  if (key.includes("contest")) return "contests";
  if (key.includes("course") || key.includes("lesson") || key.includes("assignment")) {
    return "courses";
  }
  if (key.includes("badge") || key.includes("cert") || key.includes("achiev") || key.includes("streak")) {
    return "achievements";
  }
  return "system";
}

function inferGroup(createdAtIso: string): NotificationItem["group"] {
  const created = new Date(createdAtIso);
  if (Number.isNaN(created.getTime())) return "Older";
  const now = new Date();
  const diffMs = now.getTime() - created.getTime();
  const diffDays = diffMs / (1000 * 60 * 60 * 24);
  if (diffDays < 1 && created.getDate() === now.getDate()) return "Today";
  if (diffDays < 7) return "Earlier this week";
  return "Older";
}

function formatTimestamp(createdAtIso: string): string {
  const created = new Date(createdAtIso);
  if (Number.isNaN(created.getTime())) return "";
  const diffMs = Date.now() - created.getTime();
  const mins = Math.floor(diffMs / 60_000);
  if (mins < 1) return "Just now";
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  return created.toLocaleDateString(undefined, { month: "short", day: "numeric" });
}

function toNotificationItem(dto: NotificationResponseDto): NotificationItem {
  return {
    id: dto.id,
    title: dto.title?.trim() || "Notification",
    description: dto.message?.trim() || "",
    category: inferCategory(dto),
    group: inferGroup(dto.createdAt),
    timestamp: formatTimestamp(dto.createdAt),
    read: dto.isRead,
    href: dto.data?.href || dto.data?.url || undefined,
  };
}

export function NotificationsSkeleton() {
  return (
    <SkeletonScreen label="Loading notifications" className="flex w-full flex-col gap-6 pb-12">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <Skeleton className="h-8 w-40 rounded-lg" />
          <Skeleton className="mt-2 h-4 w-72 max-w-full rounded-md" />
        </div>
        <div className="flex items-center gap-2">
          <Skeleton className="h-8 w-36 rounded-md" />
          <Skeleton className="size-8 rounded-md" />
        </div>
      </div>

      {/* Tabs + Category Filters */}
      <div className="flex flex-col gap-3 border-b border-slate-200 pb-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2">
          <Skeleton className="h-8 w-16 rounded-full" />
          <Skeleton className="h-8 w-24 rounded-full" />
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          {[76, 72, 76, 98, 68].map((w, idx) => (
            <Skeleton key={idx} className="h-6 rounded-full" style={{ width: `${w}px` }} />
          ))}
        </div>
      </div>

      {/* Grouped List */}
      <div className="space-y-6">
        <section className="space-y-2.5">
          <Skeleton className="h-3.5 w-16 rounded" />
          <div className="divide-y divide-slate-100 overflow-hidden rounded-2xl border border-slate-200/80 bg-white">
            {Array.from({ length: 4 }).map((_, idx) => (
              <div key={idx} className="flex items-start justify-between gap-4 p-4">
                <div className="flex min-w-0 flex-1 items-start gap-3">
                  <Skeleton className="mt-1.5 size-2 shrink-0 rounded-full" />
                  <div className="min-w-0 flex-1 space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <Skeleton className="h-4 w-48 max-w-[70%] rounded" />
                      <Skeleton className="h-4 w-16 rounded-full" />
                    </div>
                    <Skeleton className="h-3.5 w-full max-w-md rounded" />
                    <Skeleton className="h-3 w-16 rounded" />
                  </div>
                </div>
                {idx < 2 && <Skeleton className="h-8 w-24 shrink-0 rounded-md" />}
              </div>
            ))}
          </div>
        </section>
      </div>
    </SkeletonScreen>
  );
}

export function NotificationsPage() {
  const [tab, setTab] = useState<TabKey>("all");
  const [category, setCategory] = useState<CategoryFilter>("all");

  const {
    data,
    isPending,
    isError,
    isRefetching,
    refetch,
  } = useMyNotifications({ page: 1, pageSize: 50 });

  const markReadMutation = useMarkNotificationRead();
  const markAllMutation = useMarkAllNotificationsRead();

  const items = useMemo(
    () => (data?.items ?? []).map(toNotificationItem),
    [data?.items],
  );

  const unreadCount = useMemo(() => items.filter((n) => !n.read).length, [items]);

  const categoryCounts = useMemo<Record<NotificationCategory, number>>(() => {
    const counts: Record<NotificationCategory, number> = {
      courses: 0,
      contests: 0,
      achievements: 0,
      system: 0,
    };
    for (const item of items) {
      counts[item.category] += 1;
    }
    return counts;
  }, [items]);

  const visibleItems = useMemo(
    () =>
      items.filter((item) => {
        if (tab === "unread" && item.read) return false;
        if (category !== "all" && item.category !== category) return false;
        return true;
      }),
    [items, tab, category],
  );

  const grouped = useMemo(
    () =>
      GROUP_ORDER.map((group) => ({
        group,
        items: visibleItems.filter((item) => item.group === group),
      })).filter((section) => section.items.length > 0),
    [visibleItems],
  );

  return (
    <div className="flex w-full flex-col gap-6 pb-12">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 className="m-0 text-2xl font-semibold tracking-[-0.02em] text-slate-900 sm:text-[26px]">
            Notifications
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Stay up to date with your courses, contests, and SkillOS activity.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            disabled={unreadCount === 0 || markAllMutation.isPending}
            onClick={() => markAllMutation.mutate()}
          >
            <Check className="mr-1.5 size-4" aria-hidden="true" />
            Mark all as read
          </Button>
          <Button
            variant="ghost"
            size="icon"
            nativeButton={false}
            aria-label="Notification settings"
            render={<Link href={STUDENT_SETTINGS_PATH} />}
          >
            <Settings className="size-4" aria-hidden="true" />
          </Button>
        </div>
      </div>

      {/* Tabs + Category Filters */}
      <div className="flex flex-col gap-3 border-b border-slate-200 pb-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setTab("all")}
            className={cn(
              "cursor-pointer rounded-full px-3.5 py-1.5 text-sm font-medium transition-colors",
              tab === "all"
                ? "bg-[#3546CA] text-white"
                : "bg-slate-100 text-slate-600 hover:bg-slate-200/70",
            )}
          >
            All ({items.length})
          </button>
          <button
            type="button"
            onClick={() => setTab("unread")}
            className={cn(
              "cursor-pointer rounded-full px-3.5 py-1.5 text-sm font-medium transition-colors",
              tab === "unread"
                ? "bg-[#3546CA] text-white"
                : "bg-slate-100 text-slate-600 hover:bg-slate-200/70",
            )}
          >
            Unread ({unreadCount})
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setCategory("all")}
            className={cn(
              "cursor-pointer rounded-full px-3 py-1 text-xs font-medium transition-colors",
              category === "all"
                ? "bg-slate-900 text-white"
                : "bg-slate-100 text-slate-600 hover:bg-slate-200/70",
            )}
          >
            All topics
          </button>
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={cn(
                "cursor-pointer rounded-full px-3 py-1 text-xs font-medium transition-colors",
                category === cat
                  ? "bg-slate-900 text-white"
                  : "bg-slate-100 text-slate-600 hover:bg-slate-200/70",
              )}
            >
              {CATEGORY_LABEL[cat]} ({categoryCounts[cat]})
            </button>
          ))}
        </div>
      </div>

      {/* Body */}
      {isPending ? (
        <div className="space-y-3">
          {Array.from({ length: 4 }).map((_, idx) => (
            <div
              key={idx}
              className="flex items-start gap-3 rounded-xl border border-slate-200/80 bg-white p-4"
            >
              <Skeleton className="size-9 shrink-0 rounded-full" />
              <div className="flex-1 space-y-2">
                <Skeleton className="h-4 w-56" />
                <Skeleton className="h-3.5 w-full max-w-md" />
              </div>
            </div>
          ))}
        </div>
      ) : isError ? (
        <QueryErrorState
          what="your notifications"
          onRetry={() => void refetch()}
          isRetrying={isRefetching}
        />
      ) : grouped.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-200 bg-slate-50/60 px-6 py-16 text-center">
          <div className="flex size-12 items-center justify-center rounded-full bg-white text-slate-400 shadow-xs">
            <Bell className="size-5" aria-hidden="true" />
          </div>
          <h2 className="mt-4 text-base font-semibold text-slate-900">
            {tab === "unread" ? "You're all caught up" : "No notifications yet"}
          </h2>
          <p className="mt-1 max-w-sm text-sm text-slate-500">
            {tab === "unread"
              ? "There are no unread notifications matching your filters."
              : "Updates about your courses, assignments, and contests will appear here."}
          </p>
        </div>
      ) : (
        <div className="space-y-6">
          {grouped.map((section) => (
            <section key={section.group} className="space-y-2.5">
              <h2 className="m-0 text-xs font-semibold tracking-wider text-slate-500 uppercase">
                {section.group}
              </h2>
              <div className="divide-y divide-slate-100 overflow-hidden rounded-2xl border border-slate-200/80 bg-white">
                {section.items.map((item) => (
                  <article
                    key={item.id}
                    className={cn(
                      "flex items-start justify-between gap-4 p-4 transition-colors",
                      item.read ? "bg-white" : "bg-[#F5F7FF]",
                    )}
                  >
                    <div className="flex min-w-0 items-start gap-3">
                      <span
                        className={cn(
                          "mt-1.5 size-2 shrink-0 rounded-full",
                          item.read ? "bg-slate-200" : "bg-[#3546CA]",
                        )}
                        aria-hidden="true"
                      />
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          {item.href ? (
                            <Link
                              href={item.href}
                              onClick={() => {
                                if (!item.read) markReadMutation.mutate(item.id);
                              }}
                              className="text-sm font-semibold text-slate-900 hover:text-[#3546CA] hover:underline"
                            >
                              {item.title}
                            </Link>
                          ) : (
                            <h3 className="m-0 text-sm font-semibold text-slate-900">
                              {item.title}
                            </h3>
                          )}
                          <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10.5px] font-medium text-slate-600">
                            {CATEGORY_LABEL[item.category]}
                          </span>
                        </div>
                        {item.description && (
                          <p className="mt-1 mb-0 text-sm text-slate-600">{item.description}</p>
                        )}
                        <span className="mt-1.5 block text-xs text-slate-400">
                          {item.timestamp}
                        </span>
                      </div>
                    </div>

                    {!item.read && (
                      <Button
                        variant="ghost"
                        size="sm"
                        disabled={markReadMutation.isPending}
                        onClick={() => markReadMutation.mutate(item.id)}
                        className="shrink-0 text-xs text-slate-600 hover:text-[#3546CA]"
                      >
                        <Check className="mr-1 size-3.5" aria-hidden="true" />
                        Mark read
                      </Button>
                    )}
                  </article>
                ))}
              </div>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
