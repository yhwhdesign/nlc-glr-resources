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
/** Background for small cover tiles: the whole uploaded picture (never trimmed) on the
 *  course color, or just the color. */
export function coverStyle(c: Course): React.CSSProperties {
  return {
    background: c.coverImage ? `url("${assetUrl(c.coverImage)}") center / contain no-repeat, ${c.coverBg}` : c.coverBg,
    color: c.coverFg,
  };
}

/**
 * A course's cover. Pictures are never cropped, whatever their shape:
 * - in a fixed-shape holder (cards: `aspect-*` in className) the whole picture sits centered,
 *   with a soft blurred copy of itself filling any leftover space;
 * - with `natural`, the holder takes the picture's own shape (course page, editor preview).
 */
export function CourseCover({ course, className = "", natural = false }: { course: Course; className?: string; natural?: boolean }) {
  if (course.coverImage) {
    const src = assetUrl(course.coverImage);
    const alt = `${course.coverTitle || course.title} cover`;
    if (natural) {
      return (
        // eslint-disable-next-line @next/next/no-img-element -- static export: plain <img>
        <img src={src} alt={alt} className={`block h-auto w-full ${className.replace(/(^|\s)aspect-\S+/g, " ")}`} style={{ background: course.coverBg }} />
      );
    }
    return (
      <div className={`relative overflow-hidden ${className}`} style={{ background: course.coverBg }}>
        {/* eslint-disable-next-line @next/next/no-img-element -- decorative fill behind the real picture */}
        <img src={src} alt="" aria-hidden loading="lazy" className="absolute inset-0 h-full w-full scale-110 object-cover opacity-50 blur-2xl" />
        {/* eslint-disable-next-line @next/next/no-img-element -- static export: plain <img> */}
        <img src={src} alt={alt} loading="lazy" className="absolute inset-0 h-full w-full object-contain" />
      </div>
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
