"use client";
// LESSON PLAYER + NOTES. The heart of the app.
// - Uploaded videos, .mp4 links and Dropbox links play in our own player (progress saved).
// - YouTube / Vimeo / Google Drive links play in that site's player; students tap Mark complete.
//   Otherwise a stand-in player runs a clock, so progress, resume and completion still work.
// - Saves your position every 10 seconds, on pause, after seeking, and when you leave.
// - Notes panel: each note is stamped with the video time; tap a time to jump back.
// - Lessons panel: the course outline with checkmarks.
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  addNote, canWatch, courseHref, deleteNote, findCourse, findNextLesson, formatTime, lessonHref,
  markComplete, saveProgress, useAccess, useAllCourses, useCertificates, useNotes, useProgress, useSession,
} from "@/lib/data";
import type { Course, Lesson } from "@/lib/data";
import { EmptyState } from "@/components/EmptyState";
import { PlayIcon } from "@/components/ui";
import { resolveVideo } from "@/lib/video";

const SPEEDS = [1, 2, 10];

export function LessonPlayer() {
  const params = useSearchParams();
  const slug = params.get("c");
  const lessonId = params.get("l");
  const courses = useAllCourses();
  const user = useSession();
  const access = useAccess();
  const course = findCourse(courses, slug);
  const lesson = course?.lessons.find((l) => l.id === lessonId);

  if (!course || !lesson) {
    return (
      <main className="mx-auto max-w-[1100px] px-5 py-16 md:px-8">
        <EmptyState title="Lesson not found" body="It may have been removed, or demo data was turned off." />
      </main>
    );
  }
  if (!canWatch(course, user, access)) {
    return (
      <main className="mx-auto max-w-xl px-6 py-24 text-center">
        <h1 className="display text-5xl">Members course</h1>
        <p className="mt-4 text-mist">An admin needs to give you access to this course.</p>
        <Link href={courseHref(course.slug)} className="btn mt-8 border border-off/40">Back to course</Link>
      </main>
    );
  }
  // key: a fresh player (fresh clock, fresh draft) for every lesson
  return <Player key={lesson.id} course={course} lesson={lesson} next={findNextLesson(courses, course.slug, lesson.id)} />;
}

function Player({ course, lesson, next }: { course: Course; lesson: Lesson; next?: Lesson }) {
  const progress = useProgress();
  const allNotes = useNotes();
  const certs = useCertificates();
  const notes = allNotes.filter((n) => n.lessonId === lesson.id).sort((a, b) => a.timestampSec - b.timestampSec);
  const saved = progress[lesson.id];
  const cert = certs.find((c) => c.courseSlug === course.slug);
  const video = resolveVideo(lesson.videoUrl);
  const hasVideo = video.kind === "file";
  const isEmbed = video.kind === "embed";

  const videoRef = useRef<HTMLVideoElement>(null);
  const [duration, setDuration] = useState(lesson.durationSec);
  const [time, setTime] = useState(() => (saved && !saved.completedAt ? saved.positionSec : 0));
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState(1);
  const [tab, setTab] = useState<"notes" | "lessons">("notes");
  const [draft, setDraft] = useState("");
  const timeRef = useRef(time);
  const durRef = useRef(duration);
  useEffect(() => {
    timeRef.current = time;
    durRef.current = duration;
  }, [time, duration]);

  const persist = useCallback(() => saveProgress(lesson, timeRef.current, durRef.current), [lesson]);

  // Stand-in player clock (only when there's no real video)
  useEffect(() => {
    if (hasVideo || isEmbed || !playing) return;
    const id = window.setInterval(() => {
      const nt = Math.min(durRef.current, timeRef.current + speed);
      timeRef.current = nt;
      setTime(nt);
      if (nt >= durRef.current) setPlaying(false);
    }, 1000);
    return () => window.clearInterval(id);
  }, [hasVideo, isEmbed, playing, speed]);

  // Save every 10 seconds of watching, and when leaving the page
  const lastSaved = useRef(time);
  useEffect(() => {
    if (Math.abs(time - lastSaved.current) >= 10 || (time > 0 && time >= duration)) {
      lastSaved.current = time;
      saveProgress(lesson, time, duration);
    }
  }, [time, duration, lesson]);
  useEffect(() => () => persist(), [persist]);

  const done = !!saved?.completedAt;
  const pct = duration ? (time / duration) * 100 : 0;

  function seek(t: number) {
    const nt = Math.max(0, Math.min(duration, t));
    setTime(nt);
    timeRef.current = nt;
    if (videoRef.current) videoRef.current.currentTime = nt;
    persist();
  }
  function togglePlay() {
    if (hasVideo) {
      const v = videoRef.current;
      if (!v) return;
      if (v.paused) void v.play();
      else v.pause();
      return;
    }
    if (playing) persist();
    if (!playing && time >= duration) setTime(0);
    setPlaying((p) => !p);
  }
  // Typing a note pauses the video; saving it plays again, but only if typing was what paused it.
  const resumeAfterNote = useRef(false);
  function pauseForTyping() {
    const wasPlaying = hasVideo ? !!videoRef.current && !videoRef.current.paused : playing;
    if (!wasPlaying) return;
    resumeAfterNote.current = true;
    if (hasVideo) videoRef.current?.pause();
    else togglePlay();
  }
  function saveNote() {
    if (!draft.trim()) return;
    addNote(lesson, time, draft);
    setDraft("");
    if (resumeAfterNote.current) {
      resumeAfterNote.current = false;
      if (hasVideo) void videoRef.current?.play();
      else if (!playing) togglePlay();
    }
  }

  return (
    <main className="flex flex-wrap gap-6 bg-ink px-4 pb-12 pt-6 md:px-7">
      {/* VIDEO COLUMN */}
      <section className="flex min-w-0 flex-[999_1_640px] flex-col gap-3">
        {hasVideo ? (
          <video
            ref={videoRef}
            src={video.kind === "file" ? video.src : undefined}
            controls
            playsInline
            preload="metadata"
            className="aspect-video w-full rounded-2xl bg-black"
            onLoadedMetadata={(e) => {
              const v = e.currentTarget;
              if (Number.isFinite(v.duration) && v.duration > 0) setDuration(Math.round(v.duration));
              if (timeRef.current > 0 && timeRef.current < v.duration) v.currentTime = timeRef.current;
            }}
            onTimeUpdate={(e) => {
              timeRef.current = e.currentTarget.currentTime;
              setTime(e.currentTarget.currentTime);
            }}
            onPlay={() => setPlaying(true)}
            onPause={(e) => {
              setPlaying(false);
              saveProgress(lesson, e.currentTarget.currentTime, durRef.current);
            }}
            onSeeked={(e) => saveProgress(lesson, e.currentTarget.currentTime, durRef.current)}
            onEnded={(e) => saveProgress(lesson, e.currentTarget.currentTime, durRef.current)}
          />
        ) : video.kind === "embed" ? (
          <div className="flex flex-col gap-2">
            <iframe
              src={video.src}
              title={`${lesson.title} (video)`}
              allow="autoplay; fullscreen; picture-in-picture; encrypted-media"
              allowFullScreen
              referrerPolicy="strict-origin-when-cross-origin"
              className="aspect-video w-full rounded-2xl border-0 bg-black"
            />
            <p className="text-xs text-mist">Playing from {video.provider}. Tap &ldquo;Mark complete&rdquo; when you finish.</p>
          </div>
        ) : (
          <div className="relative aspect-video overflow-hidden rounded-2xl bg-navy">
            <div aria-hidden className="display absolute left-6 top-6 text-[40px] sm:left-10 sm:top-9 sm:text-[64px]">
              Lesson {lesson.order}
              <br />
              <span className="text-teal">{lesson.title}</span>
            </div>
            <span className="absolute right-4 top-4 rounded bg-black/40 px-2 py-1 text-xs text-mist">Video placeholder</span>
            <button
              type="button"
              onClick={togglePlay}
              aria-label={playing ? "Pause" : "Play"}
              className="absolute left-1/2 top-[46%] flex h-[76px] w-[76px] -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-off/95 text-charcoal"
            >
              {playing ? (
                <svg width="28" height="28" viewBox="0 0 24 24" fill="currentColor" aria-hidden><path d="M7 5h4v14H7zM13 5h4v14h-4z" /></svg>
              ) : (
                <PlayIcon size={30} />
              )}
            </button>
            <div className="absolute inset-x-0 bottom-0 flex items-center gap-4 bg-gradient-to-t from-black/75 to-transparent px-5 pb-3.5 pt-10 text-sm">
              <span>{formatTime(time)} / {formatTime(duration)}</span>
              <span className="flex-1" />
              <label className="flex items-center gap-2 text-mist">
                Speed
                <select value={speed} onChange={(e) => setSpeed(Number(e.target.value))} className="rounded bg-black/50 px-1.5 py-1 text-off">
                  {SPEEDS.map((s) => (
                    <option key={s} value={s}>{s}×{s === 10 ? " (demo)" : ""}</option>
                  ))}
                </select>
              </label>
            </div>
          </div>
        )}

        {/* Timeline: progress + a white mark for every note (click to jump) */}
        <div className={`relative h-2 rounded-full bg-off/15 ${isEmbed ? "hidden" : ""}`} aria-label="Lesson timeline">
          <div className="h-full rounded-full bg-teal" style={{ width: `${pct}%` }} />
          {notes.map((n) => (
            <button
              key={n.id}
              type="button"
              onClick={() => seek(n.timestampSec)}
              title={`Note at ${formatTime(n.timestampSec)}`}
              aria-label={`Jump to note at ${formatTime(n.timestampSec)}`}
              className="absolute -top-1.5 z-10 h-5 w-1.5 -translate-x-1/2 rounded bg-off"
              style={{ left: `${duration ? (n.timestampSec / duration) * 100 : 0}%` }}
            />
          ))}
          {!hasVideo && (
            <input
              type="range"
              aria-label="Seek"
              min={0}
              max={duration}
              value={time}
              onChange={(e) => setTime(Number(e.target.value))}
              onMouseUp={persist}
              onTouchEnd={persist}
              className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
            />
          )}
        </div>

        <div className="mt-2 flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="kicker text-[15px]">{course.title} · Lesson {lesson.order}</p>
            <h1 className="display text-[36px] sm:text-[44px]">{lesson.title}</h1>
          </div>
          <div className="flex flex-wrap gap-2.5">
            <button type="button" onClick={() => markComplete(lesson)} disabled={done} className="btn border border-off/35 disabled:opacity-50">
              {done ? "✓ Completed" : "Mark complete"}
            </button>
            {next && (
              <Link href={lessonHref(course.slug, next.id)} className="btn bg-teal text-charcoal">Next lesson →</Link>
            )}
          </div>
        </div>
        {cert && (
          <div className="rounded-xl border border-teal/50 bg-teal/10 p-4 text-sm">
            🎉 Course complete! Certificate <strong>{cert.code}</strong> is ready under{" "}
            <Link href="/my-learning/#certificates" className="text-teal underline">My Learning</Link>.
            <span className="text-mist"> (On the real site it&apos;s also emailed to you.)</span>
          </div>
        )}
        {lesson.summary && <p className="max-w-[760px] whitespace-pre-line break-words text-[17px] leading-relaxed text-mist">{lesson.summary}</p>}
      </section>

      {/* SIDE PANEL: notes + lessons */}
      <aside className="flex min-w-0 max-w-full flex-[1_1_360px] flex-col overflow-hidden rounded-2xl border border-off/10 bg-charcoal">
        <div role="tablist" aria-label="Lesson panel" className="grid grid-cols-2 border-b border-off/10">
          {(["notes", "lessons"] as const).map((t) => (
            <button
              key={t}
              type="button"
              role="tab"
              aria-selected={tab === t}
              onClick={() => setTab(t)}
              className={`h-14 text-sm font-semibold uppercase tracking-[2px] ${tab === t ? "text-teal shadow-[inset_0_-3px_0_var(--color-teal)]" : "text-mist"}`}
            >
              {t === "notes" ? `My notes (${notes.length})` : "Lessons"}
            </button>
          ))}
        </div>

        {tab === "notes" ? (
          <div className="flex flex-col gap-4 p-5">
            <div className="flex flex-col gap-2.5 rounded-xl bg-off p-3.5 text-charcoal">
              <label htmlFor="note" className="text-xs font-semibold uppercase tracking-[1.5px] text-teal-dark">
                New note at {formatTime(time)}
              </label>
              <textarea
                id="note"
                rows={3}
                value={draft}
                onFocus={pauseForTyping}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
                    e.preventDefault();
                    saveNote();
                  }
                }}
                onChange={(e) => setDraft(e.target.value)}
                placeholder="Type a thought, a verse, a question…"
                className="resize-none bg-transparent text-base leading-normal outline-none"
              />
              <div className="flex items-center justify-between gap-2.5">
                <span className="text-xs text-muted">Video pauses while you type and plays again when you save</span>
                <button type="button" onClick={saveNote} className="btn h-10 min-h-0 bg-navy px-4 text-[13px] text-off">Save note</button>
              </div>
            </div>
            {notes.length === 0 && <p className="text-sm text-mist">No notes yet for this lesson.</p>}
            <ul className="flex flex-col gap-2.5">
              {notes.map((n) => (
                <li key={n.id} className="flex items-start gap-3 rounded-xl bg-off/5 p-3">
                  <button
                    type="button"
                    onClick={() => seek(n.timestampSec)}
                    aria-label={`Jump to ${formatTime(n.timestampSec)}`}
                    className="h-[30px] flex-none rounded-full border border-teal px-2.5 text-[13px] font-semibold text-teal"
                  >
                    {formatTime(n.timestampSec)}
                  </button>
                  <span className="flex-1 text-[15px] leading-normal">{n.body}</span>
                  <button type="button" onClick={() => deleteNote(n.id)} aria-label="Delete note" className="h-8 w-8 flex-none rounded text-mist hover:text-off">✕</button>
                </li>
              ))}
            </ul>
          </div>
        ) : (
          <ol className="flex flex-col gap-1 p-3">
            {course.lessons.map((l) => {
              const p = progress[l.id];
              const now = l.id === lesson.id;
              return (
                <li key={l.id}>
                  <Link href={lessonHref(course.slug, l.id)} className={`flex items-center gap-3.5 rounded-[10px] p-3 ${now ? "bg-teal/15" : "hover:bg-off/5"}`}>
                    <span className={`flex h-8 w-8 flex-none items-center justify-center rounded-full text-[13px] font-semibold ${p?.completedAt ? "bg-teal text-charcoal" : now ? "bg-off text-charcoal" : "bg-off/10 text-mist"}`}>
                      {p?.completedAt ? "✓" : l.order}
                    </span>
                    <span className="flex flex-col">
                      <span className="text-[15px] font-medium">{l.title}</span>
                      <span className="text-xs text-mist">{now ? "Now playing · " : ""}{Math.round(l.durationSec / 60)} min</span>
                    </span>
                  </Link>
                </li>
              );
            })}
          </ol>
        )}
      </aside>
    </main>
  );
}
