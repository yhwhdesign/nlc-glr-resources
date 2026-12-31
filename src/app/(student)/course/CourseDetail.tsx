"use client";
// COURSE DETAIL. Summary, lesson list with your progress, and the start/continue button.
// Members-only courses show a lock until an admin gives you access.
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { CourseCover, ProgressBar } from "@/components/ui";
import { EmptyState } from "@/components/EmptyState";
import {
  canWatch, courseStats, findCourse, formatDuration, lessonHref, useAccess, useAllCourses, useProgress, useSession,
} from "@/lib/data";

export function CourseDetail() {
  const slug = useSearchParams().get("c");
  const user = useSession();
  const course = findCourse(useAllCourses(), slug);
  const access = useAccess();
  const progress = useProgress();

  // Unknown course, or a draft that only admins may preview
  if (!course || (!course.isPublished && user?.role !== "admin")) {
    return (
      <main className="mx-auto max-w-[1100px] px-5 py-16 md:px-8">
        <EmptyState title="Course not found" body="It may have been removed, or demo data was turned off." />
      </main>
    );
  }

  const stats = courseStats(course, progress);
  const allowed = canWatch(course, user, access);
  const total = course.lessons.reduce((s, l) => s + l.durationSec, 0);

  return (
    <main className="mx-auto max-w-[1100px] px-5 pb-20 pt-12 md:px-8">
      <Link href="/#courses" className="text-sm uppercase tracking-[1.5px] text-mist hover:text-teal">← All courses</Link>
      {!course.isPublished && (
        <p className="mt-4 rounded-lg bg-[#8a5a00] px-4 py-2 text-sm">Draft: only admins can see this course until it&apos;s published.</p>
      )}
      <div className="mt-6 grid items-start gap-10 md:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
        <CourseCover course={course} natural className="aspect-[4/3] self-start rounded-[18px]" />
        <div className="flex min-w-0 flex-col gap-4">
          <p className="kicker">{course.accessType === "free" ? "Free course" : "Members course"}</p>
          <h1 className="display text-[56px]">{course.title}</h1>
          {course.summary && <p className="whitespace-pre-line break-words text-lg leading-relaxed text-mist">{course.summary}</p>}
          <p className="text-sm text-mist">{course.lessons.length} lessons · {formatDuration(total)}</p>
          <div className="flex items-center gap-3">
            <ProgressBar pct={stats.pct} className="flex-1" />
            <span className="text-sm text-mist">{stats.done} of {stats.total} done</span>
          </div>
          {course.lessons.length === 0 ? (
            <p className="text-mist">No lessons yet.</p>
          ) : allowed && stats.resume ? (
            <Link href={lessonHref(course.slug, stats.resume.id)} className="btn mt-2 self-start bg-teal text-charcoal">
              {stats.done === stats.total ? "Watch again" : stats.started ? "Continue" : "Start course"}
            </Link>
          ) : (
            <div className="mt-2 rounded-xl border border-off/15 bg-card p-4 text-mist">
              🔒 This course is for members. An admin can give you access.
            </div>
          )}
        </div>
      </div>

      {course.lessons.length > 0 && <h2 className="display mb-4 mt-14 text-[32px] font-semibold">Lessons</h2>}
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
                <Link href={lessonHref(course.slug, l.id)} className="flex items-center gap-4 rounded-xl bg-card p-3.5 hover:ring-2 hover:ring-teal">{row}</Link>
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
