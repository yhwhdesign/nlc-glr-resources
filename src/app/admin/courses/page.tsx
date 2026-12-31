"use client";
// ADMIN · COURSES & VIDEOS.
// Demo ON: shows the sample courses (read-only).
// Demo OFF: add, reorder, publish and edit your own courses; back them up with Export / Import.
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { coverStyle } from "@/components/ui";
import {
  createCourse, editCourseHref, courseHref, exportContent, formatDuration, importContent, moveCourse, neonEnabled, setDemoMode,
  useAllCourses, useSettings,
} from "@/lib/data";

const card = "overflow-hidden rounded-[14px] border border-[#E9E7E4] bg-white";
const small = "h-9 rounded-lg border border-mist bg-white px-3 text-[13px] disabled:opacity-40";

export default function AdminCoursesPage() {
  const { demo } = useSettings();
  const courses = useAllCourses();
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [message, setMessage] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);

  function create(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim()) return;
    const slug = createCourse(title);
    setTitle("");
    router.push(editCourseHref(slug));
  }

  function download() {
    const blob = new Blob([exportContent()], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `nlc-glr-content-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(a.href);
    setMessage("Backup downloaded.");
  }

  async function upload(file: File) {
    try {
      const n = importContent(await file.text());
      setMessage(`Loaded ${n} course${n === 1 ? "" : "s"} from the backup.`);
    } catch (err) {
      setMessage(err instanceof Error ? err.message : "Couldn't read that file.");
    }
  }

  return (
    <main className="flex flex-col gap-6">
      <div>
        <h1 className="display text-[46px]">Courses &amp; videos</h1>
        <p className="mt-1.5 text-[15px] text-muted">
          {demo ? "You're looking at the sample courses." : "Add courses and lessons here. Students only see courses you publish."}
        </p>
      </div>

      {demo ? (
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-[14px] bg-[#EAF4F7] px-5 py-4 text-teal-dark">
          <span>Demo data is on. Turn it off to start adding your own courses.</span>
          <button type="button" onClick={() => setDemoMode(false)} className="btn bg-navy text-off">Turn demo off</button>
        </div>
      ) : (
        <>
          <form onSubmit={create} className={`${card} flex flex-wrap items-end gap-3 p-4`}>
            <div className="flex min-w-[240px] flex-1 flex-col gap-1.5">
              <label htmlFor="new-course" className="text-xs font-semibold uppercase tracking-[1px] text-muted">New course title</label>
              <input id="new-course" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Foundations of Faith" className="h-11 rounded-lg border border-mist px-3" />
            </div>
            <button type="submit" className="btn bg-teal text-charcoal">+ Add course</button>
          </form>

          <div className="flex flex-wrap items-center gap-3 rounded-[14px] border border-[#E9E7E4] bg-white px-4 py-3 text-sm">
            <span className="flex-1 text-muted">
              {neonEnabled
                ? "Saved in the database. Export a backup now and then, or to copy courses from the dev site to the live site."
                : "Saved in this browser only (not connected to the database). Download a backup now and then."}
            </span>
            <button type="button" onClick={download} className={small} disabled={courses.length === 0}>Export backup</button>
            <button type="button" onClick={() => fileRef.current?.click()} className={small}>Import backup</button>
            <input
              ref={fileRef}
              type="file"
              accept="application/json,.json"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) void upload(f);
                e.target.value = "";
              }}
            />
          </div>
          {message && <p role="status" className="text-sm text-teal-dark">{message}</p>}
        </>
      )}

      {!demo && courses.length === 0 && (
        <div className="rounded-[14px] border border-dashed border-[#B9B4B1] bg-white p-10 text-center text-muted">
          No courses yet. Type a title above and press <strong>Add course</strong>.
        </div>
      )}

      <div className="flex flex-col gap-4">
        {courses.map((c, i) => (
          <section key={c.slug} className={card}>
            <div className="flex flex-wrap items-center gap-4 p-4">
              <span className="display flex h-16 w-24 items-end rounded-[10px] p-2 text-[15px]" style={coverStyle(c)}>{c.coverImage ? "" : c.coverTitle}</span>
              <div className="flex min-w-[200px] flex-1 flex-col">
                <h2 className="flex flex-wrap items-center gap-2 text-lg font-semibold">
                  {c.title}
                  <span className={`rounded-full px-2 py-0.5 text-[11px] font-semibold uppercase tracking-[1px] ${c.isPublished ? "bg-[#E3F1EC] text-[#1F6B4F]" : "bg-[#F6EBD9] text-[#8a5a00]"}`}>
                    {c.isPublished ? "Published" : "Draft"}
                  </span>
                </h2>
                <span className="text-[13px] text-muted">
                  {c.lessons.length} lessons · {formatDuration(c.lessons.reduce((s, l) => s + l.durationSec, 0))} · {c.accessType === "free" ? "Free" : "Members"}
                </span>
              </div>
              {!demo && (
                <div className="flex gap-2">
                  <button type="button" className={small} aria-label={`Move ${c.title} up`} disabled={i === 0} onClick={() => moveCourse(c.slug, -1)}>↑</button>
                  <button type="button" className={small} aria-label={`Move ${c.title} down`} disabled={i === courses.length - 1} onClick={() => moveCourse(c.slug, 1)}>↓</button>
                  <Link href={editCourseHref(c.slug)} className="btn h-9 min-h-0 bg-navy px-4 text-[13px] text-off">Edit</Link>
                </div>
              )}
              <Link href={courseHref(c.slug)} className="text-sm font-medium text-teal-dark underline">View as student</Link>
            </div>
            {c.lessons.length > 0 && (
              <ol className="border-t border-[#EFEDEA]">
                {c.lessons.map((l) => (
                  <li key={l.id} className="flex items-center justify-between gap-3 border-b border-[#F2F0EE] px-4 py-2.5 text-[14px] last:border-b-0">
                    <span>{l.order}. {l.title}</span>
                    <span className="text-muted">{l.videoUrl ? "Video linked" : "No video yet"} · {Math.round(l.durationSec / 60)} min</span>
                  </li>
                ))}
              </ol>
            )}
          </section>
        ))}
      </div>
    </main>
  );
}
