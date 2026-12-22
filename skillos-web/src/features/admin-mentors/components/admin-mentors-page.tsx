"use client";

import { useCallback, useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { ColumnFiltersState, PaginationState } from "@tanstack/react-table";
import {
  BookOpen,
  Copy,
  Mail,
  Plus,
  UserCheck,
  Users,
} from "lucide-react";
import { toast } from "sonner";
import { api } from "@/api/client";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { queryKeys } from "@/lib/query/keys";
import { useDebouncedValue } from "@/lib/use-debounced-value";
import type { AdminMentorRowDto } from "@/services/admin-mentors-api";
import { getErrorMessage } from "@/services/errors";
import { AdminMentorsDataTable } from "./admin-mentors-data-table";

export function AdminMentorsPage() {
  const queryClient = useQueryClient();
  const [pagination, setPagination] = useState<PaginationState>({
    pageIndex: 0,
    pageSize: 20,
  });
  const [globalFilter, setGlobalFilter] = useState("");
  const [columnFilters, setColumnFilters] = useState<ColumnFiltersState>([]);
  const debouncedSearch = useDebouncedValue(globalFilter.trim(), 300);

  const [inviteOpen, setInviteOpen] = useState(false);
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [title, setTitle] = useState("SkillOS Mentor");
  const [bio, setBio] = useState("");
  const [courseId, setCourseId] = useState<string>("none");
  const [lastActivationUrl, setLastActivationUrl] = useState<string | null>(null);
  const [removeTarget, setRemoveTarget] = useState<AdminMentorRowDto | null>(null);

  const statusFilter = useMemo(() => {
    const entry = columnFilters.find((f) => f.id === "status");
    return typeof entry?.value === "string" && entry.value ? entry.value : undefined;
  }, [columnFilters]);

  const mentorFilter = useMemo(() => {
    const entry = columnFilters.find((f) => f.id === "mentor");
    return typeof entry?.value === "string" && entry.value.trim() ? entry.value.trim() : undefined;
  }, [columnFilters]);

  const titleFilter = useMemo(() => {
    const entry = columnFilters.find((f) => f.id === "title");
    return typeof entry?.value === "string" && entry.value.trim() ? entry.value.trim() : undefined;
  }, [columnFilters]);

  const courseFilter = useMemo(() => {
    const entry = columnFilters.find((f) => f.id === "assignedCourses");
    return typeof entry?.value === "string" && entry.value.trim() ? entry.value.trim() : undefined;
  }, [columnFilters]);

  const queryParams = useMemo(
    () => ({
      search: debouncedSearch || undefined,
      status: statusFilter,
      mentor: mentorFilter,
      title: titleFilter,
      course: courseFilter,
      page: pagination.pageIndex + 1,
      pageSize: pagination.pageSize,
    }),
    [debouncedSearch, statusFilter, mentorFilter, titleFilter, courseFilter, pagination.pageIndex, pagination.pageSize],
  );

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: queryKeys.adminMentors.list(queryParams),
    queryFn: ({ signal }) => api.adminMentors.list(queryParams, signal),
    select: (res) => res.data,
    staleTime: 30_000,
  });

  const inviteMutation = useMutation({
    mutationFn: () =>
      api.adminMentors.invite({
        fullName: fullName.trim(),
        email: email.trim(),
        title: title.trim() || undefined,
        bio: bio.trim() || undefined,
        courseId: courseId === "none" ? undefined : courseId,
      }),
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.adminMentors.all() });
      const url = res.data?.activationUrl;
      if (url) {
        setLastActivationUrl(url);
        toast.success("SkillOS Mentor invited! Activation link is ready.");
      } else {
        toast.success("SkillOS Mentor linked and activated.");
        setInviteOpen(false);
        resetForm();
      }
    },
    onError: (err) => {
      toast.error(getErrorMessage(err, "Failed to invite SkillOS mentor."));
    },
  });

  const { mutate: resendInvite, isPending: isResending } = useMutation({
    mutationFn: (id: string) => api.adminMentors.resendInvite(id),
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.adminMentors.all() });
      toast.success("Mentor invitation resent.");
      if (res.data?.activationUrl) {
        navigator.clipboard?.writeText(res.data.activationUrl).catch(() => { });
      }
    },
    onError: (err) => toast.error(getErrorMessage(err, "Failed to resend invitation.")),
  });

  const removeMutation = useMutation({
    mutationFn: (id: string) => api.adminMentors.revokeOrRemove(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.adminMentors.all() });
      toast.success("Mentor / invitation removed.");
      setRemoveTarget(null);
    },
    onError: (err) => toast.error(getErrorMessage(err, "Failed to remove mentor.")),
  });

  const resetForm = useCallback(() => {
    setFullName("");
    setEmail("");
    setTitle("SkillOS Mentor");
    setBio("");
    setCourseId("none");
    setLastActivationUrl(null);
  }, []);

  const handleOpenInvite = useCallback(() => {
    resetForm();
    setInviteOpen(true);
  }, [resetForm]);

  const handleGlobalFilterChange = useCallback(
    (updater: string | ((old: string) => string)) => {
      setGlobalFilter(updater);
      setPagination((prev) => ({ ...prev, pageIndex: 0 }));
    },
    [],
  );

  const handleColumnFiltersChange = useCallback(
    (updater: ColumnFiltersState | ((old: ColumnFiltersState) => ColumnFiltersState)) => {
      setColumnFilters(updater);
      setPagination((prev) => ({ ...prev, pageIndex: 0 }));
    },
    [],
  );

  const summary = data?.summary;
  const items = data?.items ?? [];
  const totalCount = data?.totalCount ?? 0;
  const availableCourses = useMemo(
    () => data?.availableCourses ?? [],
    [data?.availableCourses],
  );
  const selectedCourseTitle = useMemo(() => {
    if (courseId === "none") return "No course assigned yet";
    return availableCourses.find((c) => c.id === courseId)?.title ?? "No course assigned yet";
  }, [availableCourses, courseId]);

  return (
    <div className="flex flex-col gap-5 pt-2">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-[28px] font-extrabold tracking-tight text-foreground sm:text-4xl">
            SkillOS Mentors
          </h1>
          <p className="mt-1 text-base text-muted-foreground">
            Invite and manage mentors for standalone SkillOS courses.
          </p>
        </div>
        <Button
          type="button"
          onClick={handleOpenInvite}
          className="h-11 gap-2 self-start rounded-lg bg-brand px-5 text-base font-semibold text-white hover:bg-brand-hover cursor-pointer sm:self-auto"
        >
          <Plus className="size-4" />
          <span>Invite SkillOS Mentor</span>
        </Button>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { label: "Total Mentors", value: summary?.totalMentors ?? 0, icon: Users, tone: "bg-brand" },
          { label: "Active Mentors", value: summary?.activeMentors ?? 0, icon: UserCheck, tone: "bg-emerald-600" },
          { label: "Pending Invites", value: summary?.pendingInvites ?? 0, icon: Mail, tone: "bg-amber-500" },
          { label: "SkillOS Courses", value: summary?.assignedCourses ?? 0, icon: BookOpen, tone: "bg-purple-600" },
        ].map(({ label, value, icon: Icon, tone }) => (
          <div key={label} className="flex items-center gap-4 rounded-2xl border border-border bg-card p-4">
            <div className={`flex size-12 shrink-0 items-center justify-center rounded-full text-white ${tone}`}>
              <Icon className="size-5" />
            </div>
            <div>
              <div className="text-[28px] leading-tight font-bold tabular-nums text-foreground">
                {isLoading ? <Skeleton className="h-8 w-12" /> : value}
              </div>
              <p className="text-sm text-muted-foreground">{label}</p>
            </div>
          </div>
        ))}
      </div>

      {isError ? (
        <div className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-border bg-card py-14 text-center">
          <p className="text-sm font-semibold text-foreground">Failed to load mentors.</p>
          <Button type="button" variant="outline" size="sm" onClick={() => refetch()}>
            Retry
          </Button>
        </div>
      ) : (
        <AdminMentorsDataTable
          items={items}
          totalCount={totalCount}
          isLoading={isLoading}
          pagination={pagination}
          onPaginationChange={setPagination}
          globalFilter={globalFilter}
          onGlobalFilterChange={handleGlobalFilterChange}
          columnFilters={columnFilters}
          onColumnFiltersChange={handleColumnFiltersChange}
          onInviteMentor={handleOpenInvite}
          onResendInvite={resendInvite}
          isResending={isResending}
          onRemoveMentor={setRemoveTarget}
        />
      )}

      <Dialog
        open={inviteOpen}
        onOpenChange={(open) => {
          setInviteOpen(open);
          if (!open) resetForm();
        }}
      >
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Invite SkillOS Mentor</DialogTitle>
            <DialogDescription>
              Send an activation invite to a SkillOS Mentor. Optionally assign them to a standalone SkillOS course.
            </DialogDescription>
          </DialogHeader>

          {lastActivationUrl ? (
            <div className="space-y-3 py-2">
              <p className="text-sm text-foreground">
                Invitation created for <span className="font-semibold">{email}</span>. Share or copy the activation link below:
              </p>
              <div className="flex items-center gap-2">
                <Input readOnly value={lastActivationUrl} className="font-mono text-xs" />
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    navigator.clipboard?.writeText(lastActivationUrl);
                    toast.success("Activation link copied!");
                  }}
                >
                  <Copy className="size-4" />
                </Button>
              </div>
              <DialogFooter>
                <Button
                  type="button"
                  onClick={() => {
                    setInviteOpen(false);
                    resetForm();
                  }}
                >
                  Done
                </Button>
              </DialogFooter>
            </div>
          ) : (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                inviteMutation.mutate();
              }}
              className="space-y-4"
            >
              <div className="space-y-1.5">
                <Label htmlFor="mentor-name">Full Name</Label>
                <Input
                  id="mentor-name"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="e.g. Dr. Aarav Sharma"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="mentor-email">Email</Label>
                <Input
                  id="mentor-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="mentor@domain.com"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="mentor-title">Title</Label>
                <Input
                  id="mentor-title"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="SkillOS Mentor"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="mentor-course">Assign SkillOS Course (Optional)</Label>
                <Select value={courseId} onValueChange={(v) => setCourseId(v ?? "none")}>
                  <SelectTrigger id="mentor-course" className="w-full font-normal">
                    <SelectValue placeholder="No course assigned yet">
                      <span className={courseId === "none" ? "text-muted-foreground" : "text-foreground truncate"}>
                        {selectedCourseTitle}
                      </span>
                    </SelectValue>
                  </SelectTrigger>
                  <SelectContent className="max-h-64">
                    <SelectItem value="none">No course assigned yet</SelectItem>
                    {availableCourses.map((c) => (
                      <SelectItem key={c.id} value={c.id}>
                        {c.title}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="mentor-bio">Bio (Optional)</Label>
                <Textarea
                  id="mentor-bio"
                  rows={2}
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                  placeholder="Short mentor bio..."
                />
              </div>
              <DialogFooter className="pt-2">
                <Button type="button" variant="outline" onClick={() => setInviteOpen(false)}>
                  Cancel
                </Button>
                <Button
                  type="submit"
                  disabled={inviteMutation.isPending}
                  className="bg-brand text-white hover:bg-brand-hover"
                >
                  {inviteMutation.isPending ? "Sending..." : "Send Invite"}
                </Button>
              </DialogFooter>
            </form>
          )}
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={Boolean(removeTarget)}
        onOpenChange={(open) => {
          if (!open) setRemoveTarget(null);
        }}
        title={removeTarget?.rowKind === "invite" ? "Revoke Invitation" : "Remove Mentor"}
        description={
          removeTarget
            ? `Are you sure you want to remove ${removeTarget.fullName}?`
            : ""
        }
        confirmText={removeTarget?.rowKind === "invite" ? "Revoke" : "Remove"}
        variant="danger"
        loading={removeMutation.isPending}
        onConfirm={() => {
          if (removeTarget) removeMutation.mutate(removeTarget.id);
        }}
      />
    </div>
  );
}
