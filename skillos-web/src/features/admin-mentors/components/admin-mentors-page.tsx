"use client";

import { useCallback, useMemo, useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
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
import { applyApiFieldErrors } from "@/components/form/api-field-errors";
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
import { useDebouncedValue } from "@/lib/use-debounced-value";
import type { AdminMentorRowDto } from "@/services/admin-mentors-api";
import { getErrorMessage } from "@/services/errors";
import {
  useInviteSkillOsMentorMutation,
  useRemoveAdminMentorMutation,
  useResendAdminMentorInviteMutation,
} from "../data/mutations";
import { useAdminMentors } from "../data/queries";
import {
  INVITE_MENTOR_DEFAULTS,
  inviteMentorSchema,
  type InviteMentorFormValues,
} from "../schemas/invite-mentor";
import { AdminMentorsDataTable } from "./admin-mentors-data-table";

export function AdminMentorsPage() {
  const [pagination, setPagination] = useState<PaginationState>({
    pageIndex: 0,
    pageSize: 20,
  });
  const [globalFilter, setGlobalFilter] = useState("");
  const [columnFilters, setColumnFilters] = useState<ColumnFiltersState>([]);
  const debouncedSearch = useDebouncedValue(globalFilter.trim(), 300);

  const [inviteOpen, setInviteOpen] = useState(false);
  const [invitedEmail, setInvitedEmail] = useState<string | null>(null);
  const [lastActivationUrl, setLastActivationUrl] = useState<string | null>(null);
  const [removeTarget, setRemoveTarget] = useState<AdminMentorRowDto | null>(null);

  const form = useForm<InviteMentorFormValues>({
    resolver: zodResolver(inviteMentorSchema),
    defaultValues: INVITE_MENTOR_DEFAULTS,
  });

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

  const { data, isLoading, isError, refetch } = useAdminMentors(queryParams);
  const inviteMutation = useInviteSkillOsMentorMutation();
  const { mutate: resendInviteMutate, isPending: isResending } = useResendAdminMentorInviteMutation();
  const removeMutation = useRemoveAdminMentorMutation();

  const resetForm = useCallback(() => {
    form.reset(INVITE_MENTOR_DEFAULTS);
    setInvitedEmail(null);
    setLastActivationUrl(null);
  }, [form]);

  const handleOpenInvite = useCallback(() => {
    resetForm();
    setInviteOpen(true);
  }, [resetForm]);

  const handleResendInvite = useCallback(
    (id: string) => {
      resendInviteMutate(id, {
        onSuccess: (res) => {
          toast.success("Mentor invitation resent.");
          if (res.data?.activationUrl) {
            navigator.clipboard?.writeText(res.data.activationUrl).catch(() => {});
          }
        },
        onError: (err) => toast.error(getErrorMessage(err, "Failed to resend invitation.")),
      });
    },
    [resendInviteMutate],
  );

  const handleRemoveConfirm = useCallback(() => {
    if (!removeTarget) return;
    removeMutation.mutate(removeTarget.id, {
      onSuccess: () => {
        toast.success("Mentor / invitation removed.");
        setRemoveTarget(null);
      },
      onError: (err) => toast.error(getErrorMessage(err, "Failed to remove mentor.")),
    });
  }, [removeMutation, removeTarget]);

  const onSubmitInvite = form.handleSubmit(async (values) => {
    try {
      const res = await inviteMutation.mutateAsync({
        fullName: values.fullName.trim(),
        email: values.email.trim(),
        title: values.title.trim() || undefined,
        bio: values.bio.trim() || undefined,
        courseId: values.courseId === "none" ? undefined : values.courseId,
      });
      const url = res.data?.activationUrl;
      if (url) {
        setInvitedEmail(values.email.trim());
        setLastActivationUrl(url);
        toast.success("SkillOS Mentor invited! Activation link is ready.");
      } else {
        toast.success("SkillOS Mentor linked and activated.");
        setInviteOpen(false);
        resetForm();
      }
    } catch (err) {
      applyApiFieldErrors(err, form.setError, ["fullName", "email", "title", "bio", "courseId"]);
      toast.error(getErrorMessage(err, "Failed to invite SkillOS mentor."));
    }
  });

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
  const watchedCourseId = form.watch("courseId");
  const selectedCourseTitle = useMemo(() => {
    if (watchedCourseId === "none") return "No course assigned yet";
    return availableCourses.find((c) => c.id === watchedCourseId)?.title ?? "No course assigned yet";
  }, [availableCourses, watchedCourseId]);

  const { errors } = form.formState;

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
          onResendInvite={handleResendInvite}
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
                Invitation created for <span className="font-semibold">{invitedEmail}</span>. Share or copy the activation link below:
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
            <form onSubmit={onSubmitInvite} noValidate className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="mentor-name">Full Name</Label>
                <Input
                  id="mentor-name"
                  {...form.register("fullName")}
                  placeholder="e.g. Dr. Aarav Sharma"
                  aria-invalid={Boolean(errors.fullName)}
                />
                {errors.fullName && (
                  <p className="text-xs text-destructive">{errors.fullName.message}</p>
                )}
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="mentor-email">Email</Label>
                <Input
                  id="mentor-email"
                  type="email"
                  {...form.register("email")}
                  placeholder="mentor@domain.com"
                  aria-invalid={Boolean(errors.email)}
                />
                {errors.email && (
                  <p className="text-xs text-destructive">{errors.email.message}</p>
                )}
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="mentor-title">Title</Label>
                <Input
                  id="mentor-title"
                  {...form.register("title")}
                  placeholder="SkillOS Mentor"
                  aria-invalid={Boolean(errors.title)}
                />
                {errors.title && (
                  <p className="text-xs text-destructive">{errors.title.message}</p>
                )}
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="mentor-course">Assign SkillOS Course (Optional)</Label>
                <Controller
                  control={form.control}
                  name="courseId"
                  render={({ field }) => (
                    <Select value={field.value} onValueChange={(v) => field.onChange(v ?? "none")}>
                      <SelectTrigger id="mentor-course" className="w-full font-normal">
                        <SelectValue placeholder="No course assigned yet">
                          <span className={field.value === "none" ? "text-muted-foreground" : "text-foreground truncate"}>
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
                  )}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="mentor-bio">Bio (Optional)</Label>
                <Textarea
                  id="mentor-bio"
                  rows={2}
                  {...form.register("bio")}
                  placeholder="Short mentor bio..."
                  aria-invalid={Boolean(errors.bio)}
                />
                {errors.bio && (
                  <p className="text-xs text-destructive">{errors.bio.message}</p>
                )}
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
        onConfirm={handleRemoveConfirm}
      />
    </div>
  );
}
