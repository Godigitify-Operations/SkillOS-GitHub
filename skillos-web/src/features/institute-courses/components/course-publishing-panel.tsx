"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ChevronDown,
  Globe,
  Megaphone,
  Pencil,
  Pin,
  Plus,
  Save,
  Send,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { api } from "@/api/client";
import { StatusPill, DotPill } from "@/components/shared/status-pill";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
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

export function CoursePublishingPanel({
  course,
}: {
  course: InstituteCourseDetailDto;
}) {
  const client = useQueryClient();
  const publication = useMutation({
    mutationFn: () =>
      api.instituteCourses.setPublication(course.courseId, !course.isPublished),
    onSuccess: async () => {
      toast.success(
        course.isPublished ? "Course unpublished" : "Course published",
      );
      await client.invalidateQueries();
    },
    onError: (error: Error) => toast.error(error.message),
  });

  return (
    <section className="overflow-hidden rounded-2xl border border-border bg-card shadow-2xs">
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
          </div>
        </div>

        <Button
          disabled={publication.isPending}
          variant={course.isPublished ? "outline" : "default"}
          className="shrink-0 self-start sm:self-center"
          onClick={() => publication.mutate()}
        >
          {publication.isPending
            ? "Saving…"
            : course.isPublished
              ? "Unpublish course"
              : "Publish course"}
        </Button>
      </div>

      {course.programmeCourseId && (
        <AnnouncementEditor mappingId={course.programmeCourseId} />
      )}
    </section>
  );
}

function AnnouncementEditor({ mappingId }: { mappingId: string }) {
  const client = useQueryClient();
  const [open, setOpen] = useState(false);
  const [id, setId] = useState<string>();
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [pinned, setPinned] = useState(false);

  const queryKey = ["managed-course-announcements", mappingId];
  const posts = useQuery({
    queryKey,
    queryFn: async () =>
      (await api.instituteCourses.announcements(mappingId)).data ?? [],
  });

  const resetForm = () => {
    setId(undefined);
    setTitle("");
    setBody("");
    setPinned(false);
  };

  const save = useMutation({
    mutationFn: (isPublished: boolean) =>
      api.instituteCourses.saveAnnouncement({
        programmeCourseId: mappingId,
        id,
        title,
        body,
        isPinned: pinned,
        isPublished,
      }),
    onSuccess: async () => {
      resetForm();
      await client.invalidateQueries({ queryKey });
      await client.invalidateQueries({ queryKey: ["learner-course"] });
      toast.success("Announcement saved");
    },
    onError: (error: Error) => toast.error(error.message),
  });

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
          <div className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
            <Megaphone className="size-4" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-sm font-semibold text-foreground">
                Batch Course Announcements
              </span>
              {!posts.isPending && (
                <Badge variant="secondary" className="h-5 px-2 text-[11px] font-medium">
                  {announcements.length}{" "}
                  {announcements.length === 1 ? "post" : "posts"}
                  {publishedCount > 0 ? ` · ${publishedCount} live` : ""}
                </Badge>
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
        <div className="grid gap-6 border-t border-border bg-muted/10 p-5 lg:grid-cols-12">
          {/* Composer Form */}
          <form
            className="flex flex-col gap-4 rounded-xl border border-border bg-background p-5 shadow-2xs lg:col-span-7"
            onSubmit={(e) => {
              e.preventDefault();
              save.mutate(true);
            }}
          >
            <div className="flex items-center justify-between gap-3 border-b border-border pb-3">
              <div className="flex items-center gap-2">
                {isEditing ? (
                  <Pencil className="size-4 text-primary" aria-hidden="true" />
                ) : (
                  <Plus className="size-4 text-primary" aria-hidden="true" />
                )}
                <h3 className="text-sm font-semibold text-foreground">
                  {isEditing ? "Edit Announcement" : "New Announcement"}
                </h3>
              </div>
              {isEditing && (
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  className="h-7 gap-1 px-2 text-xs text-muted-foreground"
                  onClick={resetForm}
                >
                  <X className="size-3.5" aria-hidden="true" />
                  Cancel edit
                </Button>
              )}
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <Label htmlFor="announcement-title" className="text-xs font-medium text-foreground">
                  Title
                </Label>
                <span className="text-[11px] tabular-nums text-muted-foreground">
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

            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <Label htmlFor="announcement-body" className="text-xs font-medium text-foreground">
                  Message
                </Label>
                <span className="text-[11px] tabular-nums text-muted-foreground">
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
                className="min-h-32 resize-y"
              />
            </div>

            <div className="flex items-center justify-between gap-4 rounded-xl border border-border bg-muted/30 px-3.5 py-2.5">
              <div className="flex items-start gap-2.5">
                <Pin
                  className="mt-0.5 size-4 shrink-0 text-muted-foreground"
                  aria-hidden="true"
                />
                <div>
                  <Label
                    htmlFor="announcement-pinned"
                    className="cursor-pointer text-xs font-medium text-foreground"
                  >
                    Pin announcement
                  </Label>
                  <p className="text-[11px] text-muted-foreground">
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

            <div className="flex flex-wrap items-center justify-end gap-2.5 border-t border-border pt-3">
              <Button
                type="button"
                variant="outline"
                disabled={!canSaveDraft}
                onClick={() => save.mutate(false)}
              >
                <Save className="size-3.5" aria-hidden="true" />
                Save as draft
              </Button>
              <Button type="submit" disabled={save.isPending}>
                <Send className="size-3.5" aria-hidden="true" />
                {save.isPending
                  ? "Saving…"
                  : isEditing
                    ? "Update & publish"
                    : "Publish announcement"}
              </Button>
            </div>
          </form>

          {/* Existing Announcements List */}
          <div className="flex flex-col gap-3 lg:col-span-5">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                Posted Announcements
              </h3>
              <span className="text-xs tabular-nums text-muted-foreground">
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
              <div className="flex flex-1 flex-col items-center justify-center rounded-xl border border-dashed border-border bg-background/60 p-6 text-center">
                <div className="mb-2 flex size-9 items-center justify-center rounded-full bg-muted text-muted-foreground">
                  <Megaphone className="size-4" aria-hidden="true" />
                </div>
                <p className="text-sm font-medium text-foreground">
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
                        "rounded-xl border bg-background p-3.5 transition-colors",
                        selected
                          ? "border-primary/50 bg-primary/5 ring-1 ring-primary/20"
                          : "border-border hover:border-border/80",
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
                        <Button
                          type="button"
                          size="sm"
                          variant="ghost"
                          className="h-7 shrink-0 gap-1 px-2 text-xs"
                          onClick={() => edit(post)}
                        >
                          <Pencil className="size-3" aria-hidden="true" />
                          Edit
                        </Button>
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
    </div>
  );
}
