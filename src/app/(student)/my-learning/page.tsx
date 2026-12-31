"use client";
// MY LEARNING (student dashboard). Stats, "pick up where you left off", your courses,
// recent notes and certificates — all built from your saved progress and notes.
import Link from "next/link";
import { ProgressBar, PlayIcon } from "@/components/ui";
import {
  courseHref, courseStats, findCourse, findLesson, formatTime, lessonHref, useAllCourses, useCertificates, useNotes, useProgress, useSession,
} from "@/lib/data";

export default function MyLearningPage() {
  const user = useSession();
  const progress = useProgress();
  const notes = useNotes();
  const certs = useCertificates();
  const all = useAllCourses();
  const courses = all.map((c) => ({ c, s: courseStats(c, progress) }));
  const mine = courses.filter(({ s }) => s.started);
  const inProgress = mine.filter(({ s }) => s.done < s.total);
  const lessonsDone = Object.values(progress).filter((p) => p.completedAt).length;
  const resume = inProgress[0];
  const recent = [...notes].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 4);

  const stats: [number, string][] = [
    [inProgress.length, "Courses in progress"],
    [lessonsDone, "Lessons finished"],
    [certs.length, "Certificates earned"],
    [notes.length, "Notes taken"],
  ];

  return (
    <main className="mx-auto flex max-w-[1320px] flex-col gap-9 px-5 pb-20 pt-12 md:px-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="kicker mb-2">Welcome back, {user?.name}</p>
          <h1 className="display text-[56px] sm:text-[72px]">My learning</h1>
        </div>
        <Link href="/#courses" className="btn border border-off/40">Browse all courses</Link>
      </div>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {stats.map(([n, label]) => (
          <div key={label} className="flex flex-col gap-1 rounded-[14px] bg-card px-5 py-5">
            <span className="font-display text-[44px] font-semibold leading-none text-teal">{n}</span>
            <span className="text-sm uppercase tracking-[1px] text-mist">{label}</span>
          </div>
        ))}
      </div>

      <div className="grid gap-7 lg:grid-cols-[2fr_1fr]">
        <div className="flex min-w-0 flex-col gap-7">
          {resume && resume.s.resume ? (
            <Link href={lessonHref(resume.c.slug, resume.s.resume.id)} className="grid overflow-hidden rounded-[18px] bg-card sm:grid-cols-[1.2fr_1fr]">
              <div className="relative min-h-[200px]" style={{ background: resume.c.coverBg, color: resume.c.coverFg }}>
                <span className="display absolute bottom-5 left-6 text-[44px]">{resume.c.coverTitle}</span>
                <span className="absolute right-5 top-5 flex h-14 w-14 items-center justify-center rounded-full bg-off text-charcoal"><PlayIcon /></span>
              </div>
              <div className="flex flex-col justify-center gap-3 p-7">
                <span className="text-xs font-semibold uppercase tracking-[2px] text-teal">Pick up where you left off</span>
                <span className="text-2xl font-medium">Lesson {resume.s.resume.order} · {resume.s.resume.title}</span>
                <span className="text-[15px] text-mist">
                  {progress[resume.s.resume.id] ? `Paused at ${formatTime(progress[resume.s.resume.id].positionSec)} · ` : ""}
                  {resume.s.done} of {resume.s.total} lessons done
                </span>
                <span className="btn mt-1.5 self-start bg-teal text-charcoal">Resume lesson</span>
              </div>
            </Link>
          ) : (
            <div className="rounded-[18px] bg-card p-8 text-mist">
              Nothing in progress yet. <Link href="/#courses" className="text-teal underline">Pick a course</Link> to get started.
            </div>
          )}

          <section aria-labelledby="mine">
            <h2 id="mine" className="display mb-4 text-[32px] font-semibold">My courses</h2>
            {mine.length === 0 && <p className="text-mist">Courses you start will show up here.</p>}
            <div className="flex flex-col gap-3">
              {mine.map(({ c, s }) => (
                <Link key={c.slug} href={courseHref(c.slug)} className="flex items-center gap-4 rounded-[14px] bg-card p-3.5 pr-5">
                  <span className="display flex h-16 w-24 flex-none items-end rounded-[10px] p-2 text-[15px]" style={{ background: c.coverBg, color: c.coverFg }}>{c.coverTitle}</span>
                  <span className="flex min-w-0 flex-1 flex-col gap-2">
                    <span className="flex justify-between gap-3">
                      <span className="text-[17px] font-medium">{c.title}</span>
                      <span className="text-[13px] font-semibold uppercase tracking-[1px] text-teal">{s.done === s.total ? "Completed" : "In progress"}</span>
                    </span>
                    <span className="flex items-center gap-3">
                      <ProgressBar pct={s.pct} className="flex-1" />
                      <span className="min-w-[92px] text-right text-[13px] text-mist">{s.done} of {s.total} lessons</span>
                    </span>
                  </span>
                </Link>
              ))}
            </div>
          </section>
        </div>

        <aside className="flex min-w-0 flex-col gap-7">
          <section aria-labelledby="notes-h" className="rounded-[18px] bg-off p-6 text-charcoal">
            <h2 id="notes-h" className="display mb-3.5 text-[28px] font-semibold">Recent notes</h2>
            {recent.length === 0 && <p className="text-[15px] text-muted">Notes you take during lessons show up here.</p>}
            <div className="flex flex-col gap-3">
              {recent.map((n) => {
                const course = findCourse(all, n.courseSlug);
                const lesson = findLesson(all, n.courseSlug, n.lessonId);
                if (!course || !lesson) return null;
                return (
                  <Link key={n.id} href={lessonHref(n.courseSlug, n.lessonId)} className="flex flex-col gap-1.5 rounded-xl bg-white px-4 py-3.5">
                    <span className="text-xs font-semibold tracking-[1px] text-teal-dark">
                      {course?.coverTitle.toUpperCase()} · L{lesson?.order} · {formatTime(n.timestampSec)}
                    </span>
                    <span className="text-[15px] leading-snug">{n.body}</span>
                  </Link>
                );
              })}
            </div>
          </section>

          <section id="certificates" aria-labelledby="cert-h" className="scroll-mt-28 rounded-[18px] bg-card p-6">
            <h2 id="cert-h" className="display mb-3.5 text-[28px] font-semibold">Certificates</h2>
            {certs.length === 0 && <p className="text-[15px] text-mist">Finish every lesson in a course to earn one.</p>}
            <div className="flex flex-col gap-2.5">
              {certs.map((c) => (
                <div key={c.code} className="flex items-center gap-3.5 rounded-xl bg-off/5 p-3">
                  <span className="flex h-11 w-11 items-center justify-center rounded-[10px] bg-teal text-charcoal">★</span>
                  <span className="flex flex-1 flex-col">
                    <span className="font-medium">{findCourse(all, c.courseSlug)?.title ?? "Removed course"}</span>
                    <span className="text-[13px] text-mist">Earned {new Date(c.issuedAt).toLocaleDateString()} · {c.code}</span>
                  </span>
                </div>
              ))}
            </div>
          </section>
        </aside>
      </div>
    </main>
  );
}
