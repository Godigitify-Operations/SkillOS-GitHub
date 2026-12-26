"use client";

import { useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { queryKeys } from "@/lib/query/keys";
import {
  useLecturePlayback,
  useSaveLectureProgress,
} from "../hooks/use-course-learning";
import { CustomVideoPlayer } from "./custom-video-player";
import { toEmbedUrl } from "@/lib/video-embed";
import type { LessonDto } from "@/services/courses-api";

export function LessonPlayer({
  lesson,
  slug,
  position,
  onClose,
}: {
  lesson: LessonDto;
  slug: string;
  position: number;
  onClose: () => void;
}) {
  const client = useQueryClient();
  const video = useRef<HTMLVideoElement>(null);
  const saved = useRef(-1);
  const queue = useRef(Promise.resolve());
  const [error, setError] = useState("");
  const [playbackFailed, setPlaybackFailed] = useState(false);
  const [markedWatched, setMarkedWatched] = useState(false);
  const playback = useLecturePlayback(lesson.id);
  const progressMutation = useSaveLectureProgress();

  async function retryPlayback() {
    setPlaybackFailed(false);
    setError("");
    await client.invalidateQueries({ queryKey: queryKeys.courseLearning.playback(lesson.id) });
    await playback.refetch();
  }

  function save(completed = false, force = false) {
    const seconds = Math.floor(video.current?.currentTime ?? position);
    if (!force && Math.abs(seconds - saved.current) < 15) return;
    saved.current = seconds;
    queue.current = queue.current.then(async () => {
      try {
        await progressMutation.mutateAsync({
          lessonId: lesson.id,
          positionSeconds: seconds,
          completed,
        });
        setError("");
        if (force || completed) await client.invalidateQueries({ queryKey: queryKeys.courseLearning.detail(slug) });
      } catch {
        setError("Progress could not be saved. Pause the video to retry.");
      }
    });
  }

  async function markWatched() {
    try {
      await progressMutation.mutateAsync({
        lessonId: lesson.id,
        positionSeconds: Math.max(Math.floor(position), 0),
        completed: true,
      });
      setError("");
      setMarkedWatched(true);
      await client.invalidateQueries({ queryKey: queryKeys.courseLearning.detail(slug) });
    } catch {
      setError("Could not mark this lesson as watched. Please try again.");
    }
  }

  const embedUrl = playback.data ? toEmbedUrl(playback.data.url) : null;
  const iframeSrc =
    embedUrl && embedUrl.includes("youtube.com/embed/") && position > 0
      ? `${embedUrl}${embedUrl.includes("?") ? "&" : "?"}start=${Math.floor(position)}`
      : embedUrl;

  return (
    <section aria-label="Lesson player" className="rounded-2xl border bg-white p-5">
      <div className="mb-4 flex items-center justify-between gap-3">
        <h2 className="font-bold">{lesson.title}</h2>
        <div className="flex items-center gap-2">
          {iframeSrc && (
            <Button
              variant={markedWatched ? "outline" : "default"}
              disabled={progressMutation.isPending || markedWatched}
              onClick={() => void markWatched()}
              className="rounded-full px-5"
            >
              {markedWatched
                ? "Marked as watched"
                : progressMutation.isPending
                  ? "Saving…"
                  : "Mark as watched"}
            </Button>
          )}
          <Button
            variant="outline"
            size="icon"
            aria-label="Close lesson"
            title="Close lesson"
            className="rounded-full"
            onClick={() => {
              if (!iframeSrc) save(false, true);
              onClose();
            }}
          >
            <X className="size-4" />
          </Button>
        </div>
      </div>
      {playback.isPending ? (
        <p>Loading video…</p>
      ) : playback.isError ? (
        <div role="alert">
          <p>{playback.error.message}</p>
          <Button onClick={() => void playback.refetch()}>Retry</Button>
        </div>
      ) : iframeSrc ? (
        <iframe
          src={iframeSrc}
          title={lesson.title}
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
          allowFullScreen
          className="aspect-video w-full rounded-xl border-0 bg-black"
        />
      ) : (
        <CustomVideoPlayer
          src={playback.data.url}
          title={lesson.title}
          initialPosition={position}
          videoRef={video}
          onTimeUpdate={() => save()}
          onPause={() => save(false, true)}
          onEnded={() => save(true, true)}
          onError={() => {
            setPlaybackFailed(true);
            setError("Playback failed. Retry to refresh the video link.");
            void client.invalidateQueries({ queryKey: queryKeys.courseLearning.playback(lesson.id) });
          }}
        />
      )}
      {error && (
        <div role="alert" className="mt-3 flex flex-wrap items-center gap-3 text-sm text-red-700">
          <p className="m-0">{error}</p>
          {playbackFailed && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={playback.isFetching}
              onClick={() => void retryPlayback()}
            >
              {playback.isFetching ? "Refreshing…" : "Retry"}
            </Button>
          )}
        </div>
      )}
    </section>
  );
}
