"use client";
// COURSE DETAIL. Summary, lesson list with your progress, and the start/continue button.
// Members-only courses show a lock until an admin gives you access.
import Link from "next/link";
import { CourseCover, ProgressBar } from "@/components/ui";
import { canWatch, courseStats, formatDuration, getCourse, useAccess, useProgress, useSession } from "@/lib/data";

export function CourseDetail({ slug }: { slug: string }) {
  const course = getCourse(slug)!;
  const user = useSession();
  const access = useAccess();
  const progress = useProgress();
  const stats = courseStats(course, progress);
  const allowed = canWatch(course, user, access);
  const total = course.lessons.reduce((s, l) => s + l.durationSec, 0);

  return (
    <main className="mx-auto max-w-[1100px] px-5 pb-20 pt-12 md:px-8">
      <Link href="/#courses" className="text-sm uppercase tracking-[1.5px] text-mist hover:text-teal">← All courses</Link>
      <div className="mt-6 grid gap-10 md:grid-cols-[1fr_1.1fr]">
        <CourseCover course={course} className="aspect-[4/3] rounded-[18px]" />
        <div className="flex flex-col gap-4">
          <p className="kicker">{course.accessType === "free" ? "Free course" : "Members course"}</p>
          <h1 className="display text-[56px]">{course.title}</h1>
          <p className="text-lg leading-relaxed text-mist">{course.summary}</p>
          <p className="text-sm text-mist">{course.lessons.length} lessons · {formatDuration(total)}</p>
          <div className="flex items-center gap-3">
            <ProgressBar pct={stats.pct} className="flex-1" />
            <span className="text-sm text-mist">{stats.done} of {stats.total} done</span>
          </div>
          {allowed ? (
            <Link href={`/learn/${course.slug}/${stats.resume.id}/`} className="btn mt-2 self-start bg-teal text-charcoal">
              {stats.done === stats.total ? "Watch again" : stats.started ? "Continue" : "Start course"}
            </Link>
          ) : (
            <div className="mt-2 rounded-xl border border-off/15 bg-card p-4 text-mist">
              🔒 This course is for members. An admin can give you access.
            </div>
          )}
        </div>
      </div>

      <h2 className="display mb-4 mt-14 text-[32px] font-semibold">Lessons</h2>
      <ol className="flex flex-col gap-2">
        {course.lessons.map((l) => {
          const p = progress[l.id];
          const row = (
            <>
              <span className={`flex h-8 w-8 flex-none items-center justify-center rounded-full text-[13px] font-semibold ${p?.completedAt ? "bg-teal text-charcoal" : "bg-off/10 text-mist"}`}>
                {p?.completedAt ? "✓" : l.order}
              </span>
              <span className="flex flex-1 flex-col">
                <span className="font-medium">{l.title}</span>
                <span className="text-xs text-mist">{formatDuration(l.durationSec)}{p && !p.completedAt ? ` · ${p.watchedPct}% watched` : ""}</span>
              </span>
            </>
          );
          return (
            <li key={l.id}>
              {allowed ? (
                <Link href={`/learn/${course.slug}/${l.id}/`} className="flex items-center gap-4 rounded-xl bg-card p-3.5 hover:ring-2 hover:ring-teal">{row}</Link>
              ) : (
                <div className="flex items-center gap-4 rounded-xl bg-card p-3.5 opacity-60">{row}</div>
              )}
            </li>
          );
        })}
      </ol>
    </main>
  );
}
