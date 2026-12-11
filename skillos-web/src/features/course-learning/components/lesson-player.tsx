"use client";
import { useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/api/client";
import { Button } from "@/components/ui/button";
import { courseLearningKey } from "../hooks/use-course-learning";
import { toEmbedUrl } from "@/lib/video-embed";
import type { LessonDto } from "@/services/courses-api";
export function LessonPlayer({ lesson, slug, position, onClose }: { lesson: LessonDto; slug: string; position: number; onClose: () => void }) {
  const client = useQueryClient();
  const video = useRef<HTMLVideoElement>(null);
  const saved = useRef(-1);
  const queue = useRef(Promise.resolve());
  const [error, setError] = useState("");
  const playback = useQuery({ queryKey: ["lecture-playback", lesson.id], queryFn: async () => {
    const result = await api.learnerCourses.playback(lesson.id);
    if (!result.data) throw new Error("Video unavailable");
    return result.data;
  }, staleTime: 0, gcTime: 0, retry: false });
  function save(completed = false, force = false) {
    const seconds = Math.floor(video.current?.currentTime ?? position);
    if (!force && Math.abs(seconds - saved.current) < 15) return;
    saved.current = seconds;
    queue.current = queue.current.then(async () => {
      try {
        await api.learnerCourses.progress(lesson.id, seconds, completed); setError("");
        if (force || completed) await client.invalidateQueries({ queryKey: courseLearningKey(slug) });
      } catch { setError("Progress could not be saved. Pause the video to retry."); }
    });
  }
  const embedUrl = playback.data ? toEmbedUrl(playback.data.url) : null;
  const iframeSrc = embedUrl && embedUrl.includes("youtube.com/embed/") && position > 0
    ? `${embedUrl}${embedUrl.includes("?") ? "&" : "?"}start=${Math.floor(position)}`
    : embedUrl;
  return <section aria-label="Lesson player" className="rounded-2xl border bg-white p-5">
    <div className="mb-4 flex items-center justify-between gap-3"><h2 className="font-bold">{lesson.title}</h2><Button variant="outline" onClick={() => { save(false, true); onClose(); }}>Close lesson</Button></div>
    {playback.isPending ? <p>Loading video…</p> : playback.isError ? <div role="alert"><p>{playback.error.message}</p><Button onClick={() => void playback.refetch()}>Retry</Button></div> :
    iframeSrc ? <iframe src={iframeSrc} title={lesson.title}
      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowFullScreen
      className="aspect-video w-full rounded-xl border-0 bg-black" /> :
    <video ref={video} controls playsInline className="aspect-video w-full rounded-xl bg-black" src={playback.data.url}
      onLoadedMetadata={() => { if (video.current) video.current.currentTime = Math.min(position, video.current.duration || position); }}
      onTimeUpdate={() => save()} onPause={() => save(false, true)} onEnded={() => save(true, true)}
      onError={() => setError("Playback failed. Reopen the lesson to refresh its video link.")} />}
    {error && <p role="alert" className="mt-3 text-sm text-red-700">{error}</p>}
  </section>;
}
