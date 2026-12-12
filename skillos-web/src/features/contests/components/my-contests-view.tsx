"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import type {
  MyContestRowItem,
  MyContestStatus,
} from "../data/types";
import { cn } from "@/lib/utils";
import { comingSoon } from "@/lib/coming-soon";

type StatusPill = "all" | MyContestStatus;

const PAGE_SIZE = 6;

export function MyContestsView({
  rows,
  totalXp,
  onViewReport,
}: {
  rows?: MyContestRowItem[];
  totalXp?: number;
  onViewReport?: (contestTitle: string) => void;
}) {
  const router = useRouter();
  const sourceRows = rows ?? [];
  const displayXp = totalXp ?? 0;
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusPill>("all");
  const [page, setPage] = useState(1);

  const counts = useMemo(() => {
    const inProgress = sourceRows.filter((r) => r.status === "in-progress").length;
    const upcoming = sourceRows.filter((r) => r.status === "upcoming").length;
    const completed = sourceRows.filter((r) => r.status === "completed").length;
    return {
      all: sourceRows.length,
      inProgress,
      upcoming,
      completed,
    };
  }, [sourceRows]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return sourceRows.filter((row) => {
      if (statusFilter !== "all" && row.status !== statusFilter) return false;
      if (q) {
        const hay = `${row.title} ${row.categoryMeta} ${row.statusLabel}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [sourceRows, search, statusFilter]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const visibleRows = filtered.slice(
    (safePage - 1) * PAGE_SIZE,
    safePage * PAGE_SIZE,
  );

  const handleRowAction = (row: MyContestRowItem) => {
    if (row.actionLabel === "View Report" && onViewReport) {
      onViewReport(row.title);
      return;
    }
    if (row.slug) {
      router.push(`/contests/${encodeURIComponent(row.slug)}`);
      return;
    }
    comingSoon(`${row.actionLabel}: ${row.title}`);
  };

  const filterPills: Array<{ id: StatusPill; label: string }> = [
    { id: "all", label: `All (${counts.all})` },
    { id: "in-progress", label: `In Progress (${counts.inProgress})` },
    { id: "upcoming", label: `Upcoming (${counts.upcoming})` },
    { id: "completed", label: `Completed (${counts.completed})` },
  ];

  return (
    <div className="space-y-5">
      {/* Summary Metric Strip */}
      <section
        aria-label="My Contests Summary"
        className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4"
      >
        <div className="flex items-center gap-3.5 rounded-[16px] border border-[#E2E8F0] bg-white p-4 shadow-[0px_2px_10px_0px_rgba(15,23,42,0.04)]">
          <div className="flex size-10 shrink-0 items-center justify-center rounded-[12px] bg-[#E8EDFF]">
            <img
              src="/contests/mc-in-progress.svg"
              alt=""
              className="size-5 object-contain"
            />
          </div>
          <div>
            <p className="text-[20px] font-bold leading-[24px] text-[#0F172A]">
              {counts.inProgress}
            </p>
            <p className="text-[12px] font-medium leading-[16px] text-[#475569]">
              In Progress
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3.5 rounded-[16px] border border-[#E2E8F0] bg-white p-4 shadow-[0px_2px_10px_0px_rgba(15,23,42,0.04)]">
          <div className="flex size-10 shrink-0 items-center justify-center rounded-[12px] bg-[#FFF7E6]">
            <img
              src="/contests/mc-upcoming.svg"
              alt=""
              className="size-5 object-contain"
            />
          </div>
          <div>
            <p className="text-[20px] font-bold leading-[24px] text-[#0F172A]">
              {counts.upcoming}
            </p>
            <p className="text-[12px] font-medium leading-[16px] text-[#475569]">
              Upcoming
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3.5 rounded-[16px] border border-[#E2E8F0] bg-white p-4 shadow-[0px_2px_10px_0px_rgba(15,23,42,0.04)]">
          <div className="flex size-10 shrink-0 items-center justify-center rounded-[12px] bg-[#E6F7EF]">
            <img
              src="/contests/mc-completed.svg"
              alt=""
              className="size-5 object-contain"
            />
          </div>
          <div>
            <p className="text-[20px] font-bold leading-[24px] text-[#0F172A]">
              {counts.completed}
            </p>
            <p className="text-[12px] font-medium leading-[16px] text-[#475569]">
              Completed
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3.5 rounded-[16px] border border-[#E2E8F0] bg-white p-4 shadow-[0px_2px_10px_0px_rgba(15,23,42,0.04)]">
          <div className="flex size-10 shrink-0 items-center justify-center rounded-[12px] bg-[#F3E8FF]">
            <img
              src="/contests/mc-xp.svg"
              alt=""
              className="size-5 object-contain"
            />
          </div>
          <div>
            <p className="text-[20px] font-bold leading-[24px] text-[#0F172A]">
              {displayXp.toLocaleString()} XP
            </p>
            <p className="text-[12px] font-medium leading-[16px] text-[#475569]">
              Total Contest XP
            </p>
          </div>
        </div>
      </section>

      {/* Filter Pills + Search */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <label className="relative flex h-[40px] w-full items-center rounded-full border border-[#E2E8F0] bg-white px-3.5 lg:max-w-[495px]">
          <img
            src="/contests/icon-search.svg"
            alt=""
            className="mr-2.5 size-[18px] shrink-0"
          />
          <input
            type="search"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Filter my contests..."
            className="w-full bg-transparent text-[13px] text-[#0F172A] placeholder:text-[#64748B] focus:outline-none"
          />
        </label>

        <div className="flex flex-wrap items-center gap-3">
          {filterPills.map((pill) => {
            const active = statusFilter === pill.id;
            return (
              <button
                key={pill.id}
                type="button"
                onClick={() => {
                  setStatusFilter(pill.id);
                  setPage(1);
                }}
                className={cn(
                  "inline-flex h-[40px] items-center justify-center rounded-full px-4 text-[13px] font-semibold transition-colors",
                  active
                    ? "bg-[#5E35E2] text-white"
                    : "border border-[#E2E8F0] bg-white text-[#475569] hover:bg-[#F8FAFC]",
                )}
              >
                {pill.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* My Contests Table */}
      <section className="overflow-hidden rounded-[16px] border border-[#E2E8F0] bg-white shadow-[0px_2px_10px_0px_rgba(15,23,42,0.04)]">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[920px] border-collapse text-left">
            <thead>
              <tr className="h-[41px] border-b border-[#E2E8F0] bg-[#F8FAFC] text-[12px] font-medium leading-[16px] text-[#475569]">
                <th className="px-4 py-2.5 font-medium">Contest &amp; Category</th>
                <th className="px-3 py-2.5 font-medium">Attempt Date</th>
                <th className="px-3 py-2.5 font-medium">Rank / Position</th>
                <th className="px-3 py-2.5 font-medium">Solved</th>
                <th className="px-3 py-2.5 font-medium">Score &amp; Accuracy</th>
                <th className="px-3 py-2.5 font-medium">Status</th>
                <th className="px-4 py-2.5 text-center font-medium">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0]">
              {visibleRows.length === 0 ? (
                <tr>
                  <td
                    colSpan={7}
                    className="px-4 py-10 text-center text-[13px] text-[#64748B]"
                  >
                    No contests match your current filter.
                  </td>
                </tr>
              ) : (
                visibleRows.map((row) => (
                  <tr key={row.id} className="h-[62px] hover:bg-[#F8FAFC]/60">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <span
                          className="flex size-9 shrink-0 items-center justify-center rounded-[12px]"
                          style={{ backgroundColor: row.iconBg }}
                        >
                          <img
                            src={row.iconSrc}
                            alt=""
                            className="size-[18px] object-contain"
                          />
                        </span>
                        <div className="min-w-0">
                          <p className="truncate text-[13px] font-semibold leading-[18px] text-[#0F172A]">
                            {row.title}
                          </p>
                          <p className="truncate text-[11px] font-semibold leading-[14px] text-[#64748B]">
                            {row.categoryMeta}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-3 py-3 text-[13px] text-[#475569] whitespace-nowrap">
                      {row.attemptDate}
                    </td>
                    <td className="px-3 py-3 whitespace-nowrap">
                      {row.rankTone === "muted" ? (
                        <span className="text-[13px] text-[#64748B]">
                          {row.rankPosition}
                        </span>
                      ) : (
                        <span
                          className={cn(
                            "inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-semibold leading-[14px]",
                            row.rankTone === "amber" &&
                              "bg-[#FFF7E6] text-[#B45309]",
                            row.rankTone === "slate" &&
                              "bg-[#F1F5F9] text-[#475569]",
                            row.rankTone === "lavender" &&
                              "bg-[#F3E8FF] text-[#6D28D9]",
                          )}
                        >
                          {row.rankPosition}
                        </span>
                      )}
                    </td>
                    <td className="px-3 py-3 text-[13px] text-[#0F172A] whitespace-nowrap">
                      <span
                        className={cn(
                          row.status === "upcoming" && "text-[#64748B]",
                        )}
                      >
                        {row.solvedLabel}
                      </span>
                    </td>
                    <td className="px-3 py-3 text-[13px] whitespace-nowrap">
                      <span
                        className={cn(
                          row.scoreTone === "green" &&
                            "font-semibold text-[#11803A]",
                          row.scoreTone === "dark" &&
                            "font-semibold text-[#0F172A]",
                          row.scoreTone === "muted" && "text-[#64748B]",
                        )}
                      >
                        {row.scoreAccuracyLabel}
                      </span>
                    </td>
                    <td className="px-3 py-3 whitespace-nowrap">
                      <span
                        className={cn(
                          "inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-semibold leading-[14px]",
                          row.status === "in-progress" &&
                            "bg-[#E8EDFF] text-[#364DD2]",
                          row.status === "upcoming" &&
                            "bg-[#FFF7E6] text-[#B45309]",
                          row.status === "completed" &&
                            "bg-[#E6F7EF] text-[#11803A]",
                        )}
                      >
                        {row.statusLabel}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-center whitespace-nowrap">
                      {row.actionLabel === "Done" ? (
                        <button
                          type="button"
                          disabled
                          className="inline-flex h-[34px] w-[125px] cursor-not-allowed items-center justify-center rounded-full border border-[#E2E8F0] bg-[#F1F5F9] text-[12px] font-semibold text-[#64748B]"
                        >
                          Done
                        </button>
                      ) : row.actionLabel === "Join" ? (
                        <button
                          type="button"
                          onClick={() => handleRowAction(row)}
                          className="inline-flex h-[34px] w-[125px] items-center justify-center rounded-full bg-[#5E35E2] text-[12px] font-semibold text-white transition-colors hover:bg-[#4e28c7]"
                        >
                          Join
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => handleRowAction(row)}
                          className="inline-flex h-[34px] w-[125px] items-center justify-center rounded-full border border-[#E2E8F0] bg-white text-[12px] font-semibold text-[#0F172A] transition-colors hover:bg-[#F8FAFC]"
                        >
                          {row.actionLabel}
                        </button>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Footer */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#E2E8F0] bg-[#F8FAFC]/50 px-4 py-3">
          <p className="text-[12px] font-medium text-[#475569]">
            Showing {visibleRows.length} of {filtered.length} contests
          </p>

          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={safePage <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="inline-flex h-[35px] items-center justify-center rounded-[10px] border border-[#E2E8F0] bg-white px-3 text-[12px] font-medium text-[#475569] hover:bg-[#F8FAFC] disabled:opacity-40"
            >
              Previous
            </button>
            {Array.from({ length: totalPages }, (_, i) => i + 1).map((pNum) => (
              <button
                key={pNum}
                type="button"
                onClick={() => setPage(pNum)}
                className={cn(
                  "inline-flex h-[35px] min-w-[35px] items-center justify-center rounded-[10px] px-3 text-[12px] font-semibold transition-colors",
                  pNum === safePage
                    ? "bg-[#5E35E2] text-white"
                    : "border border-[#E2E8F0] bg-white text-[#0F172A] hover:bg-[#F8FAFC]",
                )}
              >
                {pNum}
              </button>
            ))}
            <button
              type="button"
              disabled={safePage >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="inline-flex h-[35px] items-center justify-center rounded-[10px] border border-[#E2E8F0] bg-white px-3 text-[12px] font-medium text-[#0F172A] hover:bg-[#F8FAFC] disabled:opacity-40"
            >
              Next
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
