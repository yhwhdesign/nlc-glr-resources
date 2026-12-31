"use client";
// HOME. Hero, "continue watching" (from saved progress), the course grid, and how it works.
import Link from "next/link";
import { CourseCard, CourseCover, PlayIcon, ProgressBar } from "@/components/ui";
import { EmptyState } from "@/components/EmptyState";
import { courseHref, courseStats, lessonHref, useCourses, useProgress } from "@/lib/data";

export default function HomePage() {
  const courses = useCourses();
  const progress = useProgress();
  const featured = courses.find((c) => c.lessons.length > 0);
  const fStats = featured ? courseStats(featured, progress) : undefined;
  const inProgress = courses
    .map((c) => ({ c, s: courseStats(c, progress) }))
    .filter(({ s }) => s.started && s.done < s.total);

  return (
    <main>
      <section className={`mx-auto grid max-w-[1320px] items-center gap-16 px-5 pb-24 pt-20 md:px-8 ${featured ? "lg:grid-cols-[1.05fr_1fr]" : ""}`}>
        <div>
          <p className="kicker mb-4 text-lg">Free video courses from New Life Church</p>
          <h1 className="display text-[64px] sm:text-[104px] sm:leading-[0.88]">
            Grow in faith.
            <br />
            <span className="text-teal">Learn</span> at your pace.
          </h1>
          <p className="mb-9 mt-7 max-w-[520px] text-xl font-light leading-relaxed text-mist">
            Watch short, practical lessons on your phone or laptop, pick up right where you left off, and get a
            certificate when you finish a course.
          </p>
          <div className="flex flex-wrap gap-3.5">
            {featured && fStats?.resume && (
              <Link href={lessonHref(featured.slug, fStats.resume.id)} className="btn bg-teal text-charcoal">
                {fStats.started ? "Continue" : "Start learning"}
              </Link>
            )}
            <Link href="#courses" className="btn border border-off/40">Browse courses</Link>
          </div>
        </div>

        {featured && fStats && (
        <Link href={courseHref(featured.slug)} className="overflow-hidden rounded-[18px] bg-card shadow-2xl">
          <div className="relative">
            <CourseCover course={featured} className="aspect-video" />
            <span className="absolute bottom-7 right-7 flex h-[72px] w-[72px] items-center justify-center rounded-full bg-off text-charcoal">
              <PlayIcon size={26} />
            </span>
          </div>
          <div className="flex flex-col gap-3.5 px-6 pb-6 pt-5">
            <div className="flex items-center justify-between text-sm">
              <span className="text-xs font-semibold uppercase tracking-[2px] text-teal">Featured course</span>
              <span className="text-mist">{featured.lessons.length} lessons</span>
            </div>
            <span className="text-[22px] font-medium">{featured.title}</span>
            <div className="flex items-center gap-3">
              <ProgressBar pct={fStats.pct} className="flex-1" />
              <span className="text-[13px] text-mist">{fStats.done} of {fStats.total} done</span>
            </div>
          </div>
        </Link>
        )}
      </section>

      {inProgress.length > 0 && (
        <section className="mx-auto max-w-[1320px] px-5 pb-20 md:px-8" aria-labelledby="continue">
          <div className="mb-7 flex items-end justify-between">
            <h2 id="continue" className="display text-[44px] font-semibold">Continue watching</h2>
            <Link href="/my-learning/" className="text-sm uppercase tracking-[2px] text-teal">My learning →</Link>
          </div>
          <div className="grid gap-6 md:grid-cols-3">
            {inProgress.map(({ c, s }) => (
              <Link key={c.slug} href={s.resume ? lessonHref(c.slug, s.resume.id) : courseHref(c.slug)} className="flex items-center gap-4 rounded-[14px] bg-card p-3.5">
                <span className="flex h-[72px] w-[120px] flex-none items-center justify-center rounded-[10px]" style={{ background: c.coverBg, color: c.coverFg }}>
                  <PlayIcon />
                </span>
                <span className="flex min-w-0 flex-1 flex-col gap-1.5">
                  <span className="text-xs uppercase tracking-[1.5px] text-mist">{c.title}</span>
                  <span className="text-[17px] font-medium">Lesson {s.resume?.order} · {s.resume?.title}</span>
                  <ProgressBar pct={s.pct} />
                </span>
              </Link>
            ))}
          </div>
        </section>
      )}

      <section id="courses" className="mx-auto max-w-[1320px] scroll-mt-28 px-5 pb-24 md:px-8">
        <p className="kicker mb-1.5">The library</p>
        <h2 className="display mb-8 text-[56px] font-semibold">All courses</h2>
        {courses.length === 0 ? (
          <EmptyState title="No courses yet" body="New courses will show up here as soon as they're added." />
        ) : (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {courses.map((c) => (
              <CourseCard key={c.slug} course={c} href={courseHref(c.slug)} />
            ))}
          </div>
        )}
      </section>

      <section id="how" className="scroll-mt-24 bg-off text-charcoal">
        <div className="mx-auto max-w-[1320px] px-5 py-24 md:px-8">
          <div className="mb-14 text-center">
            <p className="kicker mb-1.5 !text-teal-dark">Simple from start to finish</p>
            <h2 className="display text-[56px] font-semibold">How it works</h2>
          </div>
          <div className="grid gap-8 md:grid-cols-3">
            {[
              ["01", "Sign in free", "Create an account with your email. Your progress follows you from phone to laptop."],
              ["02", "Watch and keep going", "Lessons save your spot automatically. Install the app to watch anywhere."],
              ["03", "Earn your certificate", "Finish every lesson and your certificate lands in your inbox, ready to print."],
            ].map(([n, t, d]) => (
              <div key={n} className="flex flex-col gap-3.5 rounded-[18px] bg-white px-8 py-9">
                <span className="font-display text-lg tracking-[3px] text-teal-dark">{n}</span>
                <h3 className="text-2xl font-semibold">{t}</h3>
                <p className="text-[17px] leading-relaxed text-[#4A4544]">{d}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </main>
  );
}
