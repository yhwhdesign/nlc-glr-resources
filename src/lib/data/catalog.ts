// Pure helpers for finding courses/lessons in a list and formatting times.
// No storage here, so they're safe anywhere.
import type { Course, Lesson } from "./types";

export function findCourse(list: Course[], slug: string | null | undefined): Course | undefined {
  return slug ? list.find((c) => c.slug === slug) : undefined;
}
export function findLesson(list: Course[], slug: string | null | undefined, lessonId: string | null | undefined): Lesson | undefined {
  return findCourse(list, slug)?.lessons.find((l) => l.id === lessonId);
}
export function findNextLesson(list: Course[], slug: string, lessonId: string): Lesson | undefined {
  const lessons = findCourse(list, slug)?.lessons ?? [];
  const i = lessons.findIndex((l) => l.id === lessonId);
  return i >= 0 ? lessons[i + 1] : undefined;
}

/** "Foundations of Faith" -> "foundations-of-faith" */
export function slugify(text: string): string {
  return (
    text
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 48) || "course"
  );
}

// ---------- Links (one place, so URLs are easy to change later) ----------
export const courseHref = (slug: string) => `/course/?c=${encodeURIComponent(slug)}`;
export const lessonHref = (slug: string, lessonId: string) =>
  `/lesson/?c=${encodeURIComponent(slug)}&l=${encodeURIComponent(lessonId)}`;
export const editCourseHref = (slug: string) => `/admin/course/?c=${encodeURIComponent(slug)}`;

// ---------- Formatting ----------
export function formatTime(totalSec: number): string {
  const s = Math.max(0, Math.floor(totalSec));
  return `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
}
export function formatDuration(totalSec: number): string {
  const m = Math.round(totalSec / 60);
  return m >= 60 ? `${Math.floor(m / 60)} hr ${m % 60} min` : `${m} min`;
}

/** Picture/file address for the page: site paths ("/assets/x.png") get the site's base path
 *  (e.g. /nlc-glr-resources/dev on GitHub Pages); full web addresses are used as-is. */
export function assetUrl(url?: string) {
  if (!url) return "";
  return url.startsWith("/") ? `${process.env.NEXT_PUBLIC_BASE_PATH ?? ""}${url}` : url;
}
