"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Bell, Check, Settings, Trash2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { STUDENT_SETTINGS_PATH } from "@/lib/routes";
import { INITIAL_NOTIFICATIONS } from "../mock-notifications";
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

export function NotificationsPage() {
  const [items, setItems] = useState<NotificationItem[]>(() => [...INITIAL_NOTIFICATIONS]);
  const [tab, setTab] = useState<TabKey>("all");
  const [category, setCategory] = useState<CategoryFilter>("all");

  const unreadCount = useMemo(() => items.filter((n) => !n.read).length, [items]);
  const readCount = items.length - unreadCount;
  const hasReadItems = readCount > 0;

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

  const markAllAsRead = () => {
    setItems((prev) => prev.map((item) => (item.read ? item : { ...item, read: true })));
  };

  const toggleRead = (id: string) => {
    setItems((prev) =>
      prev.map((item) => (item.id === id ? { ...item, read: !item.read } : item)),
    );
  };

  const dismissItem = (id: string) => {
    setItems((prev) => prev.filter((item) => item.id !== id));
  };

  const clearRead = () => {
    setItems((prev) => prev.filter((item) => !item.read));
  };

  return (
    <div className="flex w-full flex-col gap-6 pb-12">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 className="m-0 text-2xl font-semibold tracking-[-0.02em] text-slate-900 sm:text-[26px]">
            Notifications
          </h1>
          <p className="mt-1 mb-0 text-sm text-slate-500">
            Updates from your courses, contests, and Skill Passport
          </p>
        </div>

        <Button
          variant="outline"
          size="sm"
          nativeButton={false}
          render={<Link href={`${STUDENT_SETTINGS_PATH}?tab=notify`} />}
          className="w-fit gap-1.5 rounded-md border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
        >
          <Settings className="size-3.5" />
          Preferences
        </Button>
      </div>

      {/* Two-column layout: Notifications + Side Box */}
      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
        {/* Left: Main notifications column */}
        <div className="flex min-w-0 flex-col gap-6">
          {/* Underline tabs */}
          <div className="flex items-center justify-between border-b border-slate-200">
            <div role="tablist" aria-label="Notification filter" className="flex items-center gap-6">
              {(
                [
                  { key: "all", label: "All", count: items.length },
                  { key: "unread", label: "Unread", count: unreadCount },
                ] as const
              ).map((item) => {
                const active = tab === item.key;
                return (
                  <button
                    key={item.key}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setTab(item.key)}
                    className={cn(
                      "-mb-px inline-flex cursor-pointer items-center gap-1.5 border-b-2 pb-2.5 text-sm font-medium transition-colors",
                      active
                        ? "border-portal-theme-blue text-portal-theme-blue"
                        : "border-transparent text-slate-500 hover:text-slate-800",
                    )}
                  >
                    {item.label}
                    {item.count > 0 && (
                      <span
                        className={cn(
                          "text-xs",
                          active ? "text-portal-theme-blue/80" : "text-slate-400",
                        )}
                      >
                        {item.count}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            <div className="mb-2 flex items-center gap-4">
              {unreadCount > 0 && (
                <button
                  type="button"
                  onClick={markAllAsRead}
                  className="cursor-pointer text-xs font-medium text-portal-theme-blue transition-opacity hover:opacity-80"
                >
                  Mark all as read
                </button>
              )}
              {hasReadItems && (
                <button
                  type="button"
                  onClick={clearRead}
                  className="cursor-pointer text-xs font-medium text-slate-400 transition-colors hover:text-red-600"
                >
                  Clear read
                </button>
              )}
            </div>
          </div>

          {/* Grouped list */}
          {grouped.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-xl border border-slate-200 bg-white px-6 py-16 text-center">
              <Bell className="mb-2.5 size-5 text-slate-400" strokeWidth={1.75} />
              <p className="m-0 text-sm font-medium text-slate-900">All caught up</p>
              <p className="mt-1 mb-0 text-xs text-slate-500">
                {tab === "unread"
                  ? "No unread notifications to show."
                  : "No notifications match the selected category."}
              </p>
              {category !== "all" && (
                <button
                  type="button"
                  onClick={() => setCategory("all")}
                  className="mt-3 cursor-pointer text-xs font-medium text-slate-700 underline underline-offset-2 hover:text-slate-900"
                >
                  Show all categories
                </button>
              )}
            </div>
          ) : (
            <div className="flex flex-col gap-6">
              {grouped.map((section) => (
                <section key={section.group} className="flex flex-col gap-2.5">
                  <div className="flex items-baseline justify-between px-0.5">
                    <h2 className="m-0 text-sm font-semibold text-slate-900">{section.group}</h2>
                    <span className="text-xs text-slate-400">
                      {section.items.length} {section.items.length === 1 ? "item" : "items"}
                    </span>
                  </div>

                  <div className="rounded-xl border border-slate-200 bg-white px-5 py-1 divide-y divide-slate-200/80">
                    {section.items.map((item) => (
                      <div
                        key={item.id}
                        className={cn(
                          "group flex flex-col gap-3 px-2 py-4 transition-colors sm:flex-row sm:items-center sm:justify-between",
                          item.read
                            ? "bg-white hover:bg-slate-50/70"
                            : "bg-portal-theme-blue/[0.03] hover:bg-portal-theme-blue/[0.06]",
                        )}
                      >
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <p
                              className={cn(
                                "m-0 text-sm text-slate-900",
                                item.read ? "font-medium" : "font-semibold",
                              )}
                            >
                              {item.title}
                            </p>
                            <span
                              className={cn(
                                "rounded px-1.5 py-0.5 text-[11px] font-medium",
                                item.read
                                  ? "bg-slate-100 text-slate-500"
                                  : "bg-portal-theme-blue/10 text-portal-theme-blue",
                              )}
                            >
                              {CATEGORY_LABEL[item.category]}
                            </span>
                          </div>
                          <p className="mt-1 mb-0 text-xs leading-relaxed text-slate-500 sm:text-[13px]">
                            {item.description}
                          </p>
                        </div>

                        <div className="flex shrink-0 items-center gap-3 sm:pl-6">
                          <span className="text-xs whitespace-nowrap text-slate-400">
                            {item.timestamp}
                          </span>

                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => toggleRead(item.id)}
                              aria-label={item.read ? "Mark as unread" : "Mark as read"}
                              title={item.read ? "Mark as unread" : "Mark as read"}
                              className={cn(
                                "flex size-7 cursor-pointer items-center justify-center rounded-md border transition-colors",
                                item.read
                                  ? "border-slate-200 bg-white text-slate-400 hover:border-portal-theme-blue/40 hover:text-portal-theme-blue"
                                  : "border-portal-theme-blue bg-portal-theme-blue text-white hover:opacity-90",
                              )}
                            >
                              <Check className="size-3.5" strokeWidth={2.5} />
                            </button>
                            <button
                              type="button"
                              onClick={() => dismissItem(item.id)}
                              aria-label={`Dismiss ${item.title}`}
                              title="Dismiss"
                              className="flex size-7 cursor-pointer items-center justify-center rounded-md border border-transparent text-slate-300 transition-colors hover:border-slate-200 hover:bg-white hover:text-red-600"
                            >
                              <Trash2 className="size-3.5" />
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </section>
              ))}
            </div>
          )}
        </div>

        {/* Right: Separate Overview & Category Filter box */}
        <aside className="flex flex-col gap-4 lg:sticky lg:top-24">
          <div className="rounded-xl border border-slate-200 bg-white p-5">
            <h2 className="m-0 text-sm font-semibold text-slate-900">Summary</h2>
            <p className="mt-0.5 mb-4 text-xs text-slate-500">
              Quick overview of your inbox
            </p>

            <div className="grid grid-cols-3 gap-2">
              <div className="rounded-lg border border-slate-200/80 bg-slate-50/50 px-3 py-2.5">
                <p className="m-0 text-lg font-semibold leading-none text-slate-900">
                  {items.length}
                </p>
                <p className="mt-1 mb-0 text-[11px] text-slate-500">Total</p>
              </div>
              <div className="rounded-lg border border-portal-theme-blue/20 bg-portal-theme-blue/[0.04] px-3 py-2.5">
                <p className="m-0 text-lg font-semibold leading-none text-portal-theme-blue">
                  {unreadCount}
                </p>
                <p className="mt-1 mb-0 text-[11px] text-portal-theme-blue/80">Unread</p>
              </div>
              <div className="rounded-lg border border-slate-200/80 bg-slate-50/50 px-3 py-2.5">
                <p className="m-0 text-lg font-semibold leading-none text-slate-900">
                  {readCount}
                </p>
                <p className="mt-1 mb-0 text-[11px] text-slate-500">Read</p>
              </div>
            </div>

            <div className="my-5 h-px bg-slate-100" />

            <div className="flex flex-col gap-1">
              <p className="m-0 mb-1.5 text-xs font-medium text-slate-500">
                Filter by category
              </p>

              <button
                type="button"
                onClick={() => setCategory("all")}
                className={cn(
                  "flex cursor-pointer items-center justify-between rounded-md px-2.5 py-2 text-xs font-medium transition-colors",
                  category === "all"
                    ? "bg-portal-theme-blue/10 text-portal-theme-blue"
                    : "text-slate-600 hover:bg-slate-50 hover:text-slate-900",
                )}
              >
                <span>All categories</span>
                <span className={category === "all" ? "text-portal-theme-blue/80" : "text-slate-400"}>
                  {items.length}
                </span>
              </button>

              {CATEGORIES.map((cat) => {
                const active = category === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setCategory(cat)}
                    className={cn(
                      "flex cursor-pointer items-center justify-between rounded-md px-2.5 py-2 text-xs font-medium transition-colors",
                      active
                        ? "bg-portal-theme-blue/10 text-portal-theme-blue"
                        : "text-slate-600 hover:bg-slate-50 hover:text-slate-900",
                    )}
                  >
                    <span>{CATEGORY_LABEL[cat]}</span>
                    <span className={active ? "text-portal-theme-blue/80" : "text-slate-400"}>
                      {categoryCounts[cat]}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-5">
            <h2 className="m-0 text-sm font-semibold text-slate-900">Delivery settings</h2>
            <p className="mt-1 mb-3 text-xs leading-relaxed text-slate-500">
              Choose which course, contest, and Skill Passport alerts you receive in-app or by email.
            </p>
            <Button
              variant="outline"
              size="sm"
              nativeButton={false}
              render={<Link href={`${STUDENT_SETTINGS_PATH}?tab=notify`} />}
              className="w-full justify-center rounded-md border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
            >
              Manage preferences
            </Button>
          </div>
        </aside>
      </div>
    </div>
  );
}
