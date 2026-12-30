// Course catalog + formatting helpers. Safe to use on the server (at build time)
// and in the browser. Today the catalog is sample data; later it is read from Neon.
import { courses } from "./sample";
import type { Course, Lesson } from "./types";

// ---------- Courses (read-only catalog) ----------
export function getCourses(): Course[] {
  return courses;
}
export function getCourse(slug: string): Course | undefined {
  return courses.find((c) => c.slug === slug);
}
export function getLesson(slug: string, lessonId: string): Lesson | undefined {
  return getCourse(slug)?.lessons.find((l) => l.id === lessonId);
}
export function getNextLesson(slug: string, lessonId: string): Lesson | undefined {
  const list = getCourse(slug)?.lessons ?? [];
  const i = list.findIndex((l) => l.id === lessonId);
  return i >= 0 ? list[i + 1] : undefined;
}

// ---------- Helpers ----------
export function formatTime(totalSec: number): string {
  const s = Math.max(0, Math.floor(totalSec));
  return `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
}
export function formatDuration(totalSec: number): string {
  const m = Math.round(totalSec / 60);
  return m >= 60 ? `${Math.floor(m / 60)} hr ${m % 60} min` : `${m} min`;
}
