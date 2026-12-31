"use client";
// ADMIN · EDIT ONE COURSE. Course details, cover color, publish switch, and its lessons
// (add, edit, reorder, delete). Every change saves as you type.
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useState } from "react";
import {
  addLesson, assetUrl, courseHref, coverPalette, deleteCourse, deleteLesson, findCourse, moveLesson, updateCourse, updateLesson,
  useAllCourses, useSettings,
} from "@/lib/data";
import type { Lesson } from "@/lib/data";
import { deleteUploadedVideo } from "@/lib/upload";
import { CoverImage } from "./CoverImage";
import { videoLabel } from "@/lib/video";
import { VideoSource } from "./VideoSource";

const label = "text-xs font-semibold uppercase tracking-[1px] text-muted";
const input = "h-11 rounded-lg border border-mist bg-white px-3";
const small = "h-9 rounded-lg border border-mist bg-white px-3 text-[13px] disabled:opacity-40";
const card = "rounded-[14px] border border-[#E9E7E4] bg-white p-5";

export function CourseEditor() {
  const slug = useSearchParams().get("c");
  const { demo } = useSettings();
  const course = findCourse(useAllCourses(), slug);
  const router = useRouter();
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [lt, setLt] = useState("");
  const [lm, setLm] = useState("10");
  const [lv, setLv] = useState("");
  const [uploading, setUploading] = useState(false);
  const onBusy = useCallback((b: boolean) => setUploading(b), []);

  if (demo || !course) {
    return (
      <main className="flex flex-col gap-4">
        <h1 className="display text-[46px]">Edit course</h1>
        <p className="text-muted">{demo ? "Sample courses can't be edited. Turn Demo data off to work on your own courses." : "Course not found."}</p>
        <Link href="/admin/courses/" className="text-teal-dark underline">← Back to courses</Link>
      </main>
    );
  }

  function addNewLesson(e: React.FormEvent) {
    e.preventDefault();
    if (!course || !lt.trim() || uploading) return;
    addLesson(course.slug, lt, Number(lm) || 10, lv);
    setLt("");
    setLv("");
  }

  return (
    <main className="flex flex-col gap-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <Link href="/admin/courses/" className="text-sm text-teal-dark underline">← All courses</Link>
          <h1 className="display mt-2 text-[46px]">{course.title || "Untitled course"}</h1>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <Link href={courseHref(course.slug)} className="text-sm font-medium text-teal-dark underline">View as student</Link>
          <button
            type="button"
            role="switch"
            aria-checked={course.isPublished}
            onClick={() => updateCourse(course.slug, { isPublished: !course.isPublished })}
            className={`btn ${course.isPublished ? "bg-[#1F6B4F] text-off" : "bg-[#8a5a00] text-off"}`}
          >
            {course.isPublished ? "Published ✓" : "Draft: click to publish"}
          </button>
        </div>
      </div>

      {/* COURSE DETAILS */}
      <section className={`${card} grid gap-5 md:grid-cols-[1fr_220px]`}>
        <div className="flex flex-col gap-4">
          <div className="flex flex-col gap-1.5">
            <label htmlFor="c-title" className={label}>Title</label>
            <input id="c-title" className={input} value={course.title} onChange={(e) => updateCourse(course.slug, { title: e.target.value })} />
          </div>
          <div className="flex flex-col gap-1.5">
            <label htmlFor="c-cover" className={label}>Short title on the cover</label>
            <input id="c-cover" className={input} value={course.coverTitle} onChange={(e) => updateCourse(course.slug, { coverTitle: e.target.value })} />
          </div>
          <div className="flex flex-col gap-1.5">
            <label htmlFor="c-summary" className={label}>Summary</label>
            <textarea id="c-summary" rows={3} className="rounded-lg border border-mist p-3" value={course.summary} onChange={(e) => updateCourse(course.slug, { summary: e.target.value })} />
          </div>
          <fieldset className="flex flex-wrap gap-5">
            <legend className={`${label} mb-2`}>Who can watch</legend>
            {(["free", "members"] as const).map((a) => (
              <label key={a} className="flex items-center gap-2">
                <input type="radio" name="access" checked={course.accessType === a} onChange={() => updateCourse(course.slug, { accessType: a })} className="h-5 w-5 accent-teal-dark" />
                {a === "free" ? "Everyone (free)" : "Members only (admin gives access)"}
              </label>
            ))}
          </fieldset>
        </div>
        <div className="flex flex-col gap-3">
          <span className={label}>Cover</span>
          {course.coverImage ? (
            // eslint-disable-next-line @next/next/no-img-element -- static export: plain <img>
            <img src={assetUrl(course.coverImage)} alt="Cover preview" className="block aspect-[4/3] w-full rounded-[12px] object-cover" />
          ) : (
            <div className="display flex aspect-[4/3] items-end rounded-[12px] p-4 text-[30px]" style={{ background: course.coverBg, color: course.coverFg }}>
              {course.coverTitle || "Title"}
            </div>
          )}
          <div className="flex gap-2">
            {coverPalette.map(([bg, fg]) => (
              <button
                key={bg}
                type="button"
                aria-label={`Cover color ${bg}`}
                aria-pressed={course.coverBg === bg}
                onClick={() => updateCourse(course.slug, { coverBg: bg, coverFg: fg })}
                className={`h-9 w-9 rounded-full border-2 ${course.coverBg === bg ? "border-charcoal" : "border-mist"}`}
                style={{ background: bg }}
              />
            ))}
          </div>
          <CoverImage
            value={course.coverImage ?? ""}
            onChange={(url) => {
              const old = course.coverImage;
              updateCourse(course.slug, { coverImage: url });
              if (old && old !== url) void deleteUploadedVideo(old);
            }}
          />
        </div>
      </section>

      {/* LESSONS */}
      <section className="flex flex-col gap-3">
        <h2 className="display text-[30px]">Lessons ({course.lessons.length})</h2>
        {course.lessons.map((l, i) => (
          <LessonRow key={l.id} slug={course.slug} lesson={l} first={i === 0} last={i === course.lessons.length - 1} />
        ))}

        <form onSubmit={addNewLesson} className={`${card} flex flex-col gap-4`}>
          <div className="flex flex-wrap items-end gap-3">
            <div className="flex min-w-[200px] flex-[2] flex-col gap-1.5">
              <label htmlFor="l-title" className={label}>New lesson title</label>
              <input id="l-title" className={input} value={lt} onChange={(e) => setLt(e.target.value)} placeholder="e.g. Prayer: talking with God" />
            </div>
            <div className="flex w-28 flex-col gap-1.5">
              <label htmlFor="l-min" className={label}>Minutes</label>
              <input id="l-min" type="number" min={1} className={input} value={lm} onChange={(e) => setLm(e.target.value)} />
            </div>
          </div>
          <VideoSource
            value={lv}
            onBusyChange={onBusy}
            onChange={(url, sec) => {
              setLv(url);
              if (sec) setLm(String(Math.max(1, Math.round(sec / 60))));
            }}
          />
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs text-muted">The video is optional. You can add it later with Edit. Without one, students see a placeholder player.</p>
            <button type="submit" disabled={!lt.trim() || uploading} className="btn bg-teal text-charcoal disabled:opacity-50">
              {uploading ? "Wait for upload…" : "+ Add lesson"}
            </button>
          </div>
        </form>
      </section>

      {/* DANGER ZONE */}
      <section className={`${card} flex flex-wrap items-center justify-between gap-3`}>
        <span className="text-sm text-muted">Deleting a course removes it, its lessons, and any uploaded videos.</span>
        <button
          type="button"
          onClick={() => {
            if (!confirmDelete) return setConfirmDelete(true);
            course.lessons.forEach((l) => void deleteUploadedVideo(l.videoUrl));
            void deleteUploadedVideo(course.coverImage);
            deleteCourse(course.slug);
            router.push("/admin/courses/");
          }}
          className={`btn ${confirmDelete ? "bg-[#B3261E] text-off" : "border border-[#B3261E] text-[#B3261E]"}`}
        >
          {confirmDelete ? "Click again to delete" : "Delete course"}
        </button>
      </section>
    </main>
  );
}

function LessonRow({ slug, lesson, first, last }: { slug: string; lesson: Lesson; first: boolean; last: boolean }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="rounded-[14px] border border-[#E9E7E4] bg-white">
      <div className="flex flex-wrap items-center gap-3 p-3.5">
        <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#F4F3F1] text-[13px] font-semibold">{lesson.order}</span>
        <span className="flex min-w-[160px] flex-1 flex-col">
          <span className="font-medium">{lesson.title || "Untitled lesson"}</span>
          <span className="text-xs text-muted">{Math.round(lesson.durationSec / 60)} min · {videoLabel(lesson.videoUrl)}</span>
        </span>
        <button type="button" className={small} aria-label="Move lesson up" disabled={first} onClick={() => moveLesson(slug, lesson.id, -1)}>↑</button>
        <button type="button" className={small} aria-label="Move lesson down" disabled={last} onClick={() => moveLesson(slug, lesson.id, 1)}>↓</button>
        <button type="button" className={small} aria-expanded={open} onClick={() => setOpen(!open)}>{open ? "Done" : "Edit"}</button>
        <button type="button" className={`${small} text-[#B3261E]`} onClick={() => {
            void deleteUploadedVideo(lesson.videoUrl);
            deleteLesson(slug, lesson.id);
          }}>Delete</button>
      </div>
      {open && (
        <div className="grid gap-3 border-t border-[#EFEDEA] p-4 md:grid-cols-2">
          <div className="flex flex-col gap-1.5">
            <label htmlFor={`t-${lesson.id}`} className={label}>Title</label>
            <input id={`t-${lesson.id}`} className={input} value={lesson.title} onChange={(e) => updateLesson(slug, lesson.id, { title: e.target.value })} />
          </div>
          <div className="flex flex-col gap-1.5">
            <label htmlFor={`m-${lesson.id}`} className={label}>Minutes</label>
            <input
              id={`m-${lesson.id}`}
              type="number"
              min={1}
              className={input}
              value={Math.round(lesson.durationSec / 60)}
              onChange={(e) => updateLesson(slug, lesson.id, { durationSec: Math.max(1, Number(e.target.value) || 1) * 60 })}
            />
          </div>
          <div className="md:col-span-2">
            <VideoSource
              value={lesson.videoUrl ?? ""}
              onChange={(url, sec) => {
                const old = lesson.videoUrl;
                updateLesson(slug, lesson.id, { videoUrl: url, ...(sec ? { durationSec: Math.max(60, Math.round(sec)) } : {}) });
                if (old && old !== url) void deleteUploadedVideo(old);
              }}
            />
          </div>
          <div className="flex flex-col gap-1.5 md:col-span-2">
            <label htmlFor={`s-${lesson.id}`} className={label}>Summary</label>
            <textarea id={`s-${lesson.id}`} rows={2} className="rounded-lg border border-mist p-3" value={lesson.summary} onChange={(e) => updateLesson(slug, lesson.id, { summary: e.target.value })} />
          </div>
        </div>
      )}
    </div>
  );
}
