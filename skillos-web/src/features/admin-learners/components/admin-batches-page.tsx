"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Layers, Plus, Search, Users } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { ADMIN_BATCHES_PATH, ADMIN_STUDENTS_PATH } from "@/lib/routes";
import { useAdminLearnerBatches } from "../data/queries";
import { OnboardInviteWizardModal } from "./invite-modal/onboard-invite-wizard-modal";

export function AdminBatchesPage() {
  const [universityId, setUniversityId] = useState<string>("all");
  const [search, setSearch] = useState("");
  const [isInviteModalOpen, setIsInviteModalOpen] = useState(false);

  const selectedUniversityId = universityId !== "all" ? universityId : undefined;
  const { data, isLoading, isError, refetch } = useAdminLearnerBatches(selectedUniversityId);

  const universities = data?.universities ?? [];
  const batches = useMemo(() => data?.batches ?? [], [data?.batches]);

  const filteredBatches = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return batches;
    return batches.filter(
      (b) =>
        b.name.toLowerCase().includes(q) ||
        (b.code?.toLowerCase().includes(q) ?? false) ||
        (b.startYear !== undefined && String(b.startYear).includes(q)),
    );
  }, [batches, search]);

  const totalStudentsInBatches = useMemo(
    () => filteredBatches.reduce((sum, b) => sum + (b.studentCount ?? 0), 0),
    [filteredBatches],
  );

  return (
    <div className="flex flex-col gap-6 pt-2">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-foreground sm:text-[28px]">
            Batches
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            View student batches across partner institutes and invite students directly into a batch.
          </p>
        </div>

        <Button
          onClick={() => setIsInviteModalOpen(true)}
          className="h-10 gap-2 rounded-full bg-brand px-5 text-sm font-semibold text-white hover:bg-brand-hover cursor-pointer self-start sm:self-auto"
        >
          <Plus className="size-4" />
          Invite Students to Batch
        </Button>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="flex items-center gap-4 rounded-2xl border border-border bg-card p-5 shadow-xs">
          <div className="flex size-12 shrink-0 items-center justify-center rounded-full bg-brand text-white">
            <Layers className="size-5" />
          </div>
          <div>
            <p className="text-2xl leading-none font-extrabold tabular-nums text-foreground">
              {isLoading ? "—" : filteredBatches.length.toLocaleString()}
            </p>
            <p className="mt-1 text-sm font-medium text-muted-foreground">Active Batches</p>
          </div>
        </div>

        <div className="flex items-center gap-4 rounded-2xl border border-border bg-card p-5 shadow-xs">
          <div className="flex size-12 shrink-0 items-center justify-center rounded-full bg-emerald-500 text-white">
            <Users className="size-5" />
          </div>
          <div>
            <p className="text-2xl leading-none font-extrabold tabular-nums text-foreground">
              {isLoading ? "—" : totalStudentsInBatches.toLocaleString()}
            </p>
            <p className="mt-1 text-sm font-medium text-muted-foreground">Students in Batches</p>
          </div>
        </div>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative w-full sm:max-w-sm">
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search batch name, programme, or year..."
            className="h-10 pl-9"
          />
        </div>

        <Select value={universityId} onValueChange={(v) => setUniversityId(v ?? "all")}>
          <SelectTrigger className="h-10 w-full sm:w-64">
            <SelectValue placeholder="All Institutes">
              {universityId === "all"
                ? "All Institutes"
                : universities.find((u) => u.id === universityId)?.name ?? "All Institutes"}
            </SelectValue>
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Institutes</SelectItem>
            {universities.map((u) => (
              <SelectItem key={u.id} value={u.id}>
                {u.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }, (_, i) => (
            <Skeleton key={i} className="h-32 rounded-2xl" />
          ))}
        </div>
      ) : isError ? (
        <div className="rounded-2xl border border-border bg-card p-8 text-center">
          <p className="text-sm text-muted-foreground">Failed to load batches.</p>
          <Button variant="outline" size="sm" className="mt-3" onClick={() => void refetch()}>
            Retry
          </Button>
        </div>
      ) : filteredBatches.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border bg-card p-10 text-center">
          <p className="text-sm font-semibold text-foreground">No batches found</p>
          <p className="mt-1 text-xs text-muted-foreground">
            Create a batch while inviting students or adjust your institute filter.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {filteredBatches.map((batch) => (
            <div
              key={batch.id}
              className="flex flex-col justify-between gap-3 rounded-2xl border border-border bg-card p-5 shadow-xs"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <h3 className="text-base font-bold text-foreground">{batch.name}</h3>
                  <Badge variant="secondary" className="shrink-0 tabular-nums">
                    {batch.studentCount} {batch.studentCount === 1 ? "student" : "students"}
                  </Badge>
                </div>
                {batch.code && (
                  <p className="mt-1 font-mono text-xs text-muted-foreground">
                    {batch.code}
                  </p>
                )}
                {(batch.startYear || batch.endYear) && (
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    {[batch.startYear, batch.endYear].filter(Boolean).join(" – ")}
                  </p>
                )}
              </div>

              <div className="flex items-center justify-between border-t border-border/60 pt-3">
                <Link
                  href={batch.id ? `${ADMIN_BATCHES_PATH}/${encodeURIComponent(batch.id)}` : ADMIN_STUDENTS_PATH}
                  className="text-xs font-semibold text-brand hover:underline"
                >
                  Open Batch
                </Link>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="h-7 px-2.5 text-xs"
                  onClick={() => setIsInviteModalOpen(true)}
                >
                  Invite
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}

      <OnboardInviteWizardModal
        open={isInviteModalOpen}
        onOpenChange={setIsInviteModalOpen}
        onSuccess={() => {
          void refetch();
        }}
      />
    </div>
  );
}
