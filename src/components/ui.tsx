// Small shared pieces: progress bar, course cover tile, play icon, demo/environment banner.
import Link from "next/link";
import type { Course } from "@/lib/data/types";

export function ProgressBar({ pct, className = "" }: { pct: number; className?: string }) {
  return (
    <div className={`h-1.5 rounded-full bg-off/15 ${className}`} role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}>
      <div className="h-full rounded-full bg-teal" style={{ width: `${Math.min(100, pct)}%` }} />
    </div>
  );
}

export function PlayIcon({ size = 22 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden>
      <path d="M8 5v14l11-7z" />
    </svg>
  );
}

export function CourseCover({ course, className = "" }: { course: Course; className?: string }) {
  return (
    <div
      className={`relative flex flex-col justify-end p-5 ${className}`}
      style={{ background: course.coverBg, color: course.coverFg }}
    >
      <span className="display text-[40px]">{course.coverTitle}</span>
    </div>
  );
}

export function CourseCard({ course, href }: { course: Course; href: string }) {
  const free = course.accessType === "free";
  return (
    <Link href={href} className="flex flex-col overflow-hidden rounded-2xl bg-card hover:ring-2 hover:ring-teal">
      <div className="relative">
        <CourseCover course={course} className="aspect-[4/3]" />
        <span
          className={`absolute left-4 top-4 rounded-full px-2.5 py-1.5 text-[11px] font-semibold uppercase tracking-[1.5px] ${free ? "bg-off text-charcoal" : "bg-charcoal text-off"}`}
        >
          {free ? "Free" : "Members"}
        </span>
      </div>
      <div className="flex flex-col gap-1.5 px-5 pb-5 pt-4">
        <span className="text-[17px] font-medium">{course.title}</span>
        <span className="text-sm text-mist">{course.lessons.length} lessons</span>
      </div>
    </Link>
  );
}

/** Thin strip at the top of every page: says which site you're on and that data is sample-only. */
export function EnvBanner() {
  const env = process.env.NEXT_PUBLIC_SITE_ENV;
  const label = env === "prod" ? "Preview site" : env === "dev" ? "DEV site" : "Local";
  return (
    <div className={`px-4 py-1.5 text-center text-xs font-medium tracking-wide ${env === "dev" ? "bg-[#8a5a00] text-off" : "bg-navy text-mist"}`}>
      {label} · sample data only · progress and notes are saved in this browser
    </div>
  );
}
