// Small shared pieces: progress bar, course cover tile, play icon, demo/environment banner.
import Link from "next/link";
import type { Course } from "@/lib/data/types";
import { assetUrl } from "@/lib/data/catalog";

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

/** Background for small cover tiles: the uploaded picture if there is one, else the color. */
export function coverStyle(c: Course): React.CSSProperties {
  return {
    background: c.coverImage ? `${c.coverBg} url("${assetUrl(c.coverImage)}") center / cover no-repeat` : c.coverBg,
    color: c.coverFg,
  };
}

export function CourseCover({ course, className = "" }: { course: Course; className?: string }) {
  if (course.coverImage) {
    return (
      // eslint-disable-next-line @next/next/no-img-element -- static export: plain <img>
      <img
        src={assetUrl(course.coverImage)}
        alt={`${course.coverTitle || course.title} cover`}
        loading="lazy"
        className={`block w-full object-cover ${className}`}
        style={{ background: course.coverBg }}
      />
    );
  }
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
