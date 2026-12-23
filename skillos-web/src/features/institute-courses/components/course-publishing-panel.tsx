"use client";

import { useMemo, useState } from "react";
import {
  AlertTriangle,
  ChevronDown,
  Globe,
  Megaphone,
  Pencil,
  Pin,
  Plus,
  Save,
  Trash2,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { StatusPill, DotPill } from "@/components/shared/status-pill";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { FluidArrowRight } from "@/components/ui/fluid-arrow";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import type {
  InstituteCourseDetailDto,
  ManagedCourseAnnouncement,
} from "@/services/institute-courses-api";
import {
  useCourseAnnouncements,
  useDeleteCourseAnnouncement,
  useSaveCourseAnnouncement,
  useSetCoursePublication,
} from "../hooks/use-course-publishing";
import { isValidVideoSource } from "../lib/media-url";

export function CoursePublishingPanel({
  course,
}: {
  course: InstituteCourseDetailDto;
}) {
  const publication = useSetCoursePublication(course.courseId, course.slug);
  const [confirmOpen, setConfirmOpen] = useState(false);

  const readinessIssues = useMemo(() => {
    const issues: string[] = [];
    const modules = course.modules ?? [];
    if (modules.length === 0) {
      issues.push("Add at least one curriculum module.");
    } else {
      const totalItems = modules.reduce(
        (sum, m) =>
          sum + (m.lectures?.length ?? 0) + (m.labs?.length ?? 0) + (m.assignments?.length ?? 0),
        0,
      );
      if (totalItems === 0) {
        issues.push("Add at least one lecture, lab, or assignment.");
      }
      const brokenLecture = modules
        .flatMap((m) => m.lectures ?? [])
        .find((lec) => Boolean(lec.videoBlob?.trim()) && !isValidVideoSource(lec.videoBlob));
      if (brokenLecture) {
        issues.push(`Lecture "${brokenLecture.title}" has an invalid video URL.`);
      }
    }
    return issues;
  }, [course.modules]);

  const canPublish = course.isPublished || readinessIssues.length === 0;

  const handleConfirmToggle = () => {
    const nextPublished = !course.isPublished;
    publication.mutate(nextPublished, {
      onSuccess: () => {
        setConfirmOpen(false);
        toast.success(nextPublished ? "Course published" : "Course unpublished");
      },
      onError: (error: Error) => {
        setConfirmOpen(false);
        toast.error(error.message);
      },
    });
  };

  return (
    <section className="overflow-hidden rounded-2xl border border-border bg-card shadow-xs">
      <div className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3.5">
          <div
            className={cn(
              "flex size-10 shrink-0 items-center justify-center rounded-xl border",
              course.isPublished
                ? "border-emerald-200 bg-emerald-50 text-emerald-600"
                : "border-border bg-muted/60 text-muted-foreground",
            )}
          >
            <Globe className="size-4.5" aria-hidden="true" />
          </div>
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-sm font-semibold text-foreground">
                Course Visibility
              </h2>
              <StatusPill status={course.isPublished ? "published" : "draft"} />
            </div>
            <p className="text-xs text-muted-foreground">
              {course.isPublished
                ? "Published to students in the assigned batch and semester."
                : "Draft — students in the assigned batch cannot open this course yet."}
            </p>
            {!course.isPublished && readinessIssues.length > 0 && (
              <div className="mt-1.5 flex items-start gap-1.5 text-xs text-amber-700 dark:text-amber-400">
                <AlertTriangle className="mt-0.5 size-3.5 shrink-0" />
                <span>Not ready to publish: {readinessIssues.join(" ")}</span>
              </div>
            )}
          </div>
        </div>

        <Button
          disabled={publication.isPending || !canPublish}
          variant={course.isPublished ? "outline" : "default"}
          className={cn(
            "h-10 shrink-0 self-start rounded-full px-5 text-[15px] font-semibold sm:self-center",
            !course.isPublished && "bg-brand text-white hover:bg-brand-hover",
          )}
          onClick={() => setConfirmOpen(true)}
        >
          {publication.isPending
            ? "Saving…"
            : course.isPublished
              ? "Unpublish course"
              : "Publish course"}
        </Button>
      </div>

      <ConfirmDialog
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        variant={course.isPublished ? "warning" : undefined}
        title={course.isPublished ? `Unpublish "${course.title}"?` : `Publish "${course.title}"?`}
        description={
          course.isPublished
            ? "Students will no longer be able to access this course until you publish it again."
            : "This will make the course and its curriculum visible to students in the assigned batch and semester."
        }
        confirmText={course.isPublished ? "Unpublish" : "Publish Course"}
        loading={publication.isPending}
        onConfirm={handleConfirmToggle}
      />

      {course.programmeCourseId && (
        <AnnouncementEditor mappingId={course.programmeCourseId} />
      )}
    </section>
  );
}

function AnnouncementEditor({ mappingId }: { mappingId: string }) {
  const [open, setOpen] = useState(false);
  const [id, setId] = useState<string>();
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [pinned, setPinned] = useState(false);

  const posts = useCourseAnnouncements(mappingId);
  const saveMutation = useSaveCourseAnnouncement(mappingId);
  const removeAnnouncement = useDeleteCourseAnnouncement(mappingId);
  const [deleteTarget, setDeleteTarget] = useState<ManagedCourseAnnouncement | null>(null);

  const resetForm = () => {
    setId(undefined);
    setTitle("");
    setBody("");
    setPinned(false);
  };

  const save = {
    isPending: saveMutation.isPending,
    mutate: (isPublished: boolean) =>
      saveMutation.mutate(
        {
          id,
          title,
          body,
          isPinned: pinned,
          isPublished,
        },
        {
          onSuccess: () => {
            resetForm();
            toast.success("Announcement saved");
          },
          onError: (error: Error) => toast.error(error.message),
        },
      ),
  };

  function edit(post: ManagedCourseAnnouncement) {
    setId(post.id);
    setTitle(post.title);
    setBody(post.body);
    setPinned(post.isPinned);
    setOpen(true);
  }

  const announcements = posts.data ?? [];
  const publishedCount = announcements.filter((p) => p.isPublished).length;
  const isEditing = Boolean(id);
  const canSaveDraft =
    !save.isPending && title.trim().length > 0 && body.trim().length > 0;

  return (
    <div className="border-t border-border">
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((prev) => !prev)}
        className="flex w-full items-center justify-between gap-4 bg-muted/25 px-5 py-3.5 text-left transition-colors hover:bg-muted/45"
      >
        <div className="flex min-w-0 items-center gap-3">
          <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-brand-soft text-brand">
            <Megaphone className="size-4" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-sm font-semibold text-foreground">
                Batch Course Announcements
              </span>
              {!posts.isPending && (
                <span className="rounded-full border border-brand/20 bg-brand/10 px-2.5 py-0.5 text-xs font-semibold text-brand">
                  {announcements.length}{" "}
                  {announcements.length === 1 ? "post" : "posts"}
                  {publishedCount > 0 ? ` · ${publishedCount} live` : ""}
                </span>
              )}
            </div>
            <p className="truncate text-xs text-muted-foreground">
              Share schedule updates, reminders, and pinned notices with this batch.
            </p>
          </div>
        </div>
        <ChevronDown
          aria-hidden="true"
          className={cn(
            "size-4 shrink-0 text-muted-foreground transition-transform duration-200",
            open && "rotate-180",
          )}
        />
      </button>

      {open && (
        <div className="grid gap-6 border-t border-border bg-muted/15 p-5 lg:grid-cols-12">
          {/* Composer Form */}
          <form
            className="flex flex-col gap-4 rounded-2xl border border-border bg-card p-5 shadow-xs lg:col-span-7"
            onSubmit={(e) => {
              e.preventDefault();
              save.mutate(true);
            }}
          >
            <div className="flex items-center justify-between gap-3 border-b border-border/60 pb-3.5">
              <div className="flex items-center gap-2.5">
                <div className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-brand-soft text-brand">
                  {isEditing ? (
                    <Pencil className="size-4" aria-hidden="true" />
                  ) : (
                    <Plus className="size-4" aria-hidden="true" />
                  )}
                </div>
                <h3 className="text-sm font-semibold text-foreground">
                  {isEditing ? "Edit Announcement" : "New Announcement"}
                </h3>
              </div>
              {isEditing && (
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  className="h-8 gap-1 rounded-full px-3 text-xs font-semibold text-muted-foreground"
                  onClick={resetForm}
                >
                  <X className="size-3.5" aria-hidden="true" />
                  Cancel edit
                </Button>
              )}
            </div>

            <div className="flex flex-col gap-2">
              <div className="flex min-h-5 items-center justify-between gap-2">
                <Label htmlFor="announcement-title" className="leading-5 text-foreground">
                  Title
                </Label>
                <span className="text-xs leading-5 tabular-nums text-muted-foreground">
                  {title.length}/200
                </span>
              </div>
              <Input
                id="announcement-title"
                value={title}
                maxLength={200}
                required
                placeholder="e.g., Lab 2 submission deadline extended"
                onChange={(e) => setTitle(e.target.value)}
              />
            </div>

            <div className="flex flex-col gap-2">
              <div className="flex min-h-5 items-center justify-between gap-2">
                <Label htmlFor="announcement-body" className="leading-5 text-foreground">
                  Message
                </Label>
                <span className="text-xs leading-5 tabular-nums text-muted-foreground">
                  {body.length}/20000
                </span>
              </div>
              <Textarea
                id="announcement-body"
                value={body}
                maxLength={20000}
                required
                placeholder="Write a clear message for students in this batch..."
                onChange={(e) => setBody(e.target.value)}
                className="min-h-32 resize-y rounded-md text-base md:text-sm"
              />
            </div>

            <div className="flex items-center justify-between gap-4 rounded-xl border border-border/70 bg-muted/25 p-3.5">
              <div className="flex items-center gap-3">
                <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-brand-soft text-brand">
                  <Pin className="size-4" aria-hidden="true" />
                </div>
                <div>
                  <Label
                    htmlFor="announcement-pinned"
                    className="cursor-pointer text-xs font-semibold text-foreground"
                  >
                    Pin announcement
                  </Label>
                  <p className="text-xs text-muted-foreground">
                    Keep this notice highlighted at the top of the student feed.
                  </p>
                </div>
              </div>
              <Switch
                id="announcement-pinned"
                checked={pinned}
                onCheckedChange={setPinned}
              />
            </div>

            <div className="flex flex-wrap items-center justify-end gap-2.5 pt-1">
              <Button
                type="button"
                variant="outline"
                disabled={!canSaveDraft}
                onClick={() => save.mutate(false)}
                className="h-10 rounded-full px-5 text-[15px] font-semibold"
              >
                <Save className="size-4" aria-hidden="true" />
                Save as draft
              </Button>
              <Button
                type="submit"
                disabled={save.isPending}
                className="group h-10 gap-2 rounded-full bg-brand px-6 text-[15px] font-semibold text-white hover:bg-brand-hover"
              >
                {save.isPending ? (
                  "Saving…"
                ) : (
                  <>
                    {isEditing ? "Update & publish" : "Publish announcement"}
                    <FluidArrowRight
                      size={17}
                      className="transition-transform duration-200 group-hover:translate-x-1"
                    />
                  </>
                )}
              </Button>
            </div>
          </form>

          {/* Existing Announcements List */}
          <div className="flex flex-col gap-3 rounded-2xl border border-border bg-card p-5 shadow-xs lg:col-span-5">
            <div className="flex items-center justify-between gap-2 border-b border-border/60 pb-3.5">
              <h3 className="text-sm font-semibold text-foreground">
                Posted Announcements
              </h3>
              <span className="rounded-full bg-muted px-2.5 py-0.5 text-xs font-semibold tabular-nums text-muted-foreground">
                {announcements.length} total
              </span>
            </div>

            {posts.isPending ? (
              <div className="space-y-2.5">
                <Skeleton className="h-20 rounded-xl" />
                <Skeleton className="h-20 rounded-xl" />
              </div>
            ) : posts.isError ? (
              <div
                role="alert"
                className="rounded-xl border border-destructive/30 bg-destructive/5 p-4 text-xs text-destructive"
              >
                {posts.error.message}
              </div>
            ) : announcements.length === 0 ? (
              <div className="flex flex-1 flex-col items-center justify-center rounded-xl border border-border/70 bg-muted/25 p-6 text-center">
                <div className="mb-3 flex size-12 items-center justify-center rounded-full bg-brand-soft text-brand">
                  <Megaphone className="size-5" aria-hidden="true" />
                </div>
                <p className="text-sm font-semibold text-foreground">
                  No announcements yet
                </p>
                <p className="mt-1 text-xs text-muted-foreground">
                  Create your first batch announcement using the editor.
                </p>
              </div>
            ) : (
              <div className="flex max-h-[380px] flex-col gap-2.5 overflow-y-auto pr-1">
                {announcements.map((post) => {
                  const selected = id === post.id;
                  return (
                    <div
                      key={post.id}
                      className={cn(
                        "rounded-xl border p-3.5 transition-colors",
                        selected
                          ? "border-brand/50 bg-brand-soft/30 ring-1 ring-brand/20"
                          : "border-border/70 bg-muted/25 hover:border-border",
                      )}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <StatusPill
                            status={post.isPublished ? "published" : "draft"}
                            className="px-2 py-0.5 text-[11px]"
                          />
                          {post.isPinned && (
                            <DotPill
                              tone="info"
                              icon={Pin}
                              label="Pinned"
                              className="px-2 py-0.5 text-[11px]"
                            />
                          )}
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <Button
                            type="button"
                            variant="outline"
                            className="h-8 gap-1.5 rounded-full px-3 text-xs font-semibold"
                            onClick={() => edit(post)}
                          >
                            <Pencil className="size-3" aria-hidden="true" />
                            Edit
                          </Button>
                          <Button
                            type="button"
                            variant="outline"
                            className="h-8 gap-1.5 rounded-full px-3 text-xs font-semibold text-rose-600 hover:border-rose-300 hover:bg-rose-50"
                            onClick={() => setDeleteTarget(post)}
                          >
                            <Trash2 className="size-3" aria-hidden="true" />
                            Delete
                          </Button>
                        </div>
                      </div>
                      <h4 className="mt-2 line-clamp-1 text-sm font-semibold text-foreground">
                        {post.title}
                      </h4>
                      <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-muted-foreground">
                        {post.body}
                      </p>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {deleteTarget && (
        <ConfirmDialog
          open={Boolean(deleteTarget)}
          onOpenChange={(o) => !o && setDeleteTarget(null)}
          variant="danger"
          title={`Delete "${deleteTarget.title}"?`}
          description="This permanently removes the announcement from this course."
          confirmText="Delete Announcement"
          loading={removeAnnouncement.isPending}
          onConfirm={() => {
            removeAnnouncement.mutate(deleteTarget.id, {
              onSuccess: () => {
                if (id === deleteTarget.id) resetForm();
                setDeleteTarget(null);
                toast.success("Announcement deleted");
              },
              onError: (error: Error) => toast.error(error.message),
            });
          }}
        />
      )}
    </div>
  );
}
