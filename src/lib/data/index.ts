"use client";
// THE DATA LAYER. Every page gets and saves data through this file — never directly.
//
// Two modes, switched from the admin sidebar ("Demo data" toggle):
//   Demo ON  -> sample courses + sample learners (sample.ts)
//   Demo OFF -> only the courses an admin enters on /admin/courses
// Each mode keeps its own progress, notes, certificates and access, so turning
// demo off gives a clean, empty site and turning it back on brings the demo back.
//
// Today (GitHub Pages, no server) everything is saved in this browser (store.ts).
// Later (real hosting) these same functions call the backend, which talks to Neon.
// See docs/ARCHITECTURE.md.

import { courses as sampleCourses, sampleAccess, sampleProgress, sampleUsers } from "./sample";
import { findCourse, slugify } from "./catalog";
import { readKey, useStored, writeKey, clearAll } from "./store";
import type { Certificate, Course, Lesson, LessonProgress, Note, SiteSettings, User } from "./types";

export * from "./catalog";
export type { Certificate, Course, Lesson, LessonProgress, Note, SiteSettings, User } from "./types";

// Stable empty values (React needs the same object between renders)
const NO_USER: User | null = null;
const NO_PROGRESS: Record<string, LessonProgress> = {};
const NO_NOTES: Note[] = [];
const NO_CERTS: Certificate[] = [];
const NO_SENDS: Record<string, number> = {};
const NO_COURSES: Course[] = [];
const NO_ACCESS: Record<string, string[]> = {};
const DEFAULT_SETTINGS: SiteSettings = { demo: true };

/** A lesson counts as complete at this share watched (project-state.md §9). */
export const COMPLETE_AT_PCT = 90;

// ---------- Settings: demo on/off ----------
export function useSettings(): SiteSettings {
  return useStored("settings", DEFAULT_SETTINGS);
}
function isDemo(): boolean {
  return readKey("settings", DEFAULT_SETTINGS).demo;
}
export function setDemoMode(demo: boolean) {
  writeKey("settings", { ...readKey("settings", DEFAULT_SETTINGS), demo });
}
/** Storage key for the current mode, e.g. "demo:progress" or "live:progress". */
function mk(key: string, demo: boolean = isDemo()) {
  return `${demo ? "demo" : "live"}:${key}`;
}
function useModeKey(key: string) {
  return mk(key, useSettings().demo);
}

// ---------- Courses ----------
/** All courses for the current mode (admins see drafts too). */
export function useAllCourses(): Course[] {
  const { demo } = useSettings();
  const live = useStored("live:courses", NO_COURSES);
  return demo ? sampleCourses : live;
}
/** Courses students can see: published only. */
export function useCourses(): Course[] {
  const all = useAllCourses();
  return all.filter((c) => c.isPublished);
}

// ---------- Course editing (admin, demo OFF only) ----------
function readLiveCourses(): Course[] {
  return readKey("live:courses", NO_COURSES);
}
function writeLiveCourses(list: Course[]) {
  writeKey("live:courses", list);
}
const COVER_COLORS: [string, string][] = [
  ["#0D2E49", "#F7F7F7"],
  ["#61A9BC", "#23201F"],
  ["#3A3534", "#F7F7F7"],
  ["#2F6F82", "#F7F7F7"],
  ["#F7F7F7", "#0D2E49"],
];
export const coverPalette = COVER_COLORS;

/** Creates a draft course and returns its slug. */
export function createCourse(title: string): string {
  const list = readLiveCourses();
  const base = slugify(title);
  let slug = base;
  for (let n = 2; list.some((c) => c.slug === slug); n++) slug = `${base}-${n}`;
  const [coverBg, coverFg] = COVER_COLORS[list.length % COVER_COLORS.length];
  writeLiveCourses([
    ...list,
    { slug, title: title.trim(), coverTitle: title.trim(), summary: "", accessType: "free", isPublished: false, coverBg, coverFg, lessons: [] },
  ]);
  return slug;
}
export function updateCourse(slug: string, changes: Partial<Omit<Course, "slug" | "lessons">>) {
  writeLiveCourses(readLiveCourses().map((c) => (c.slug === slug ? { ...c, ...changes } : c)));
}
export function deleteCourse(slug: string) {
  writeLiveCourses(readLiveCourses().filter((c) => c.slug !== slug));
}
export function moveCourse(slug: string, dir: -1 | 1) {
  const list = [...readLiveCourses()];
  const i = list.findIndex((c) => c.slug === slug);
  const j = i + dir;
  if (i < 0 || j < 0 || j >= list.length) return;
  [list[i], list[j]] = [list[j], list[i]];
  writeLiveCourses(list);
}
function withLessons(slug: string, fn: (lessons: Lesson[]) => Lesson[]) {
  writeLiveCourses(
    readLiveCourses().map((c) => {
      if (c.slug !== slug) return c;
      const lessons = fn(c.lessons).map((l, i) => ({ ...l, order: i + 1 }));
      return { ...c, lessons };
    }),
  );
}
export function addLesson(slug: string, title: string, minutes: number, videoUrl: string) {
  withLessons(slug, (ls) => [
    ...ls,
    {
      id: `${slug}-${Math.random().toString(36).slice(2, 8)}`,
      courseSlug: slug,
      title: title.trim(),
      summary: "",
      durationSec: Math.max(1, Math.round(minutes * 60)),
      videoKey: "",
      videoUrl: videoUrl.trim(),
      order: ls.length + 1,
    },
  ]);
}
export function updateLesson(slug: string, lessonId: string, changes: Partial<Omit<Lesson, "id" | "courseSlug">>) {
  withLessons(slug, (ls) => ls.map((l) => (l.id === lessonId ? { ...l, ...changes } : l)));
}
export function deleteLesson(slug: string, lessonId: string) {
  withLessons(slug, (ls) => ls.filter((l) => l.id !== lessonId));
}
export function moveLesson(slug: string, lessonId: string, dir: -1 | 1) {
  withLessons(slug, (ls) => {
    const list = [...ls];
    const i = list.findIndex((l) => l.id === lessonId);
    const j = i + dir;
    if (i < 0 || j < 0 || j >= list.length) return ls;
    [list[i], list[j]] = [list[j], list[i]];
    return list;
  });
}

/** Backup of everything entered in admin (and later: the file we import into Neon). */
export function exportContent(): string {
  return JSON.stringify({ app: "nlc-glr-resources", version: 1, exportedAt: new Date().toISOString(), courses: readLiveCourses() }, null, 2);
}
/** Replaces the entered courses with the ones in a backup file. Returns how many were loaded. */
export function importContent(json: string): number {
  const data = JSON.parse(json) as { app?: string; courses?: Course[] };
  if (data.app !== "nlc-glr-resources" || !Array.isArray(data.courses)) throw new Error("This isn't an NLC GLR Resources backup file.");
  writeLiveCourses(data.courses);
  return data.courses.length;
}

// ---------- Session (DEMO sign-in — replaced by Better Auth on real hosting) ----------
export function useSession(): User | null {
  return useStored<User | null>("session", NO_USER);
}
export function signIn(name: string, email: string, asAdmin: boolean) {
  const user: User = {
    id: "me",
    name: name.trim() || email.split("@")[0] || "Student",
    email: email.trim(),
    role: asAdmin ? "admin" : "student",
  };
  writeKey("session", user);
}
export function signOut() {
  writeKey("session", null);
}
/** Wipes everything this site saved in the browser (both modes, entered content too). */
export function resetDemo() {
  clearAll();
}

// ---------- Access (the admin lock icons; the paywall later) ----------
export function useAccess(): Record<string, string[]> {
  const { demo } = useSettings();
  return useStored(mk("access", demo), demo ? sampleAccess : NO_ACCESS);
}
export function toggleAccess(userId: string, courseSlug: string) {
  const demo = isDemo();
  const all = readKey(mk("access", demo), demo ? sampleAccess : NO_ACCESS);
  const mine = all[userId] ?? [];
  const next = mine.includes(courseSlug) ? mine.filter((s) => s !== courseSlug) : [...mine, courseSlug];
  writeKey(mk("access", demo), { ...all, [userId]: next });
}
export function canWatch(course: Course, user: User | null, access: Record<string, string[]>): boolean {
  if (!user) return false;
  if (user.role === "admin") return true;
  if (!course.isPublished) return false;
  if (course.accessType === "free") return true;
  return (access[user.id] ?? []).includes(course.slug);
}

// ---------- Progress ----------
export function useProgress(): Record<string, LessonProgress> {
  return useStored(useModeKey("progress"), NO_PROGRESS);
}
export function saveProgress(lesson: Lesson, positionSec: number, durationSec: number = lesson.durationSec) {
  const key = mk("progress");
  const all = readKey(key, NO_PROGRESS);
  const prev = all[lesson.id];
  const pct = Math.min(100, Math.round((positionSec / Math.max(1, durationSec)) * 100));
  const watchedPct = Math.max(prev?.watchedPct ?? 0, pct);
  const completedAt = prev?.completedAt ?? (watchedPct >= COMPLETE_AT_PCT ? new Date().toISOString() : null);
  writeKey(key, { ...all, [lesson.id]: { lessonId: lesson.id, positionSec, watchedPct, completedAt } });
  if (completedAt && !prev?.completedAt) checkCourseComplete(lesson.courseSlug);
}
export function markComplete(lesson: Lesson) {
  const key = mk("progress");
  const all = readKey(key, NO_PROGRESS);
  const prev = all[lesson.id];
  writeKey(key, {
    ...all,
    [lesson.id]: {
      lessonId: lesson.id,
      positionSec: prev?.positionSec ?? 0,
      watchedPct: 100,
      completedAt: prev?.completedAt ?? new Date().toISOString(),
    },
  });
  checkCourseComplete(lesson.courseSlug);
}
export function courseStats(course: Course, progress: Record<string, LessonProgress>) {
  const total = course.lessons.length;
  const done = course.lessons.filter((l) => progress[l.id]?.completedAt).length;
  const started = course.lessons.some((l) => progress[l.id]);
  const resume =
    course.lessons.find((l) => progress[l.id] && !progress[l.id].completedAt) ??
    course.lessons.find((l) => !progress[l.id]?.completedAt) ??
    course.lessons[0];
  return { done, total, pct: total ? Math.round((done / total) * 100) : 0, started, resume: resume as Lesson | undefined };
}

// ---------- Certificates ----------
export function useCertificates(): Certificate[] {
  return useStored(useModeKey("certificates"), NO_CERTS);
}
function checkCourseComplete(courseSlug: string) {
  const list = isDemo() ? sampleCourses : readLiveCourses();
  const course = findCourse(list, courseSlug);
  if (!course || course.lessons.length === 0) return;
  const progress = readKey(mk("progress"), NO_PROGRESS);
  if (!course.lessons.every((l) => progress[l.id]?.completedAt)) return;
  const key = mk("certificates");
  const certs = readKey(key, NO_CERTS);
  if (certs.some((c) => c.courseSlug === courseSlug)) return;
  const code = `GLR-${courseSlug.slice(0, 3).toUpperCase()}-${Math.random().toString(36).slice(2, 7).toUpperCase()}`;
  // Real version: create the PDF, store it, and email it through Resend.
  writeKey(key, [...certs, { courseSlug, code, issuedAt: new Date().toISOString(), emailCount: 1 }]);
}
/** Admin "send / resend certificate" — counts sends. */
export function useCertificateSends(): Record<string, number> {
  return useStored(useModeKey("cert-sends"), NO_SENDS);
}
export function sendCertificate(userId: string, courseSlug: string) {
  const key = mk("cert-sends");
  const all = readKey(key, NO_SENDS);
  const k = `${userId}:${courseSlug}`;
  writeKey(key, { ...all, [k]: (all[k] ?? 0) + 1 });
}

// ---------- Notes ----------
export function useNotes(): Note[] {
  return useStored(useModeKey("notes"), NO_NOTES);
}
export function addNote(lesson: Lesson, timestampSec: number, body: string) {
  const key = mk("notes");
  const note: Note = {
    id: Math.random().toString(36).slice(2),
    lessonId: lesson.id,
    courseSlug: lesson.courseSlug,
    timestampSec: Math.floor(timestampSec),
    body: body.trim(),
    createdAt: new Date().toISOString(),
  };
  writeKey(key, [...readKey(key, NO_NOTES), note]);
}
export function deleteNote(id: string) {
  const key = mk("notes");
  writeKey(key, readKey(key, NO_NOTES).filter((n) => n.id !== id));
}

// ---------- Admin views of learners ----------
/** Demo: sample learners. Live: real learner lists need accounts (Phase 2), so only you for now. */
export function useLearners(): { learners: User[]; isSample: boolean } {
  const { demo } = useSettings();
  const me = useSession();
  if (demo) return { learners: sampleUsers, isSample: true };
  return { learners: me ? [me] : [], isSample: false };
}
/** Percent of a course a learner has completed. */
export function useLearnerProgress(): (userId: string, course: Course) => number {
  const { demo } = useSettings();
  const progress = useProgress();
  return (userId, course) => {
    if (demo) return sampleProgress[userId]?.[course.slug] ?? 0;
    return userId === "me" ? courseStats(course, progress).pct : 0;
  };
}
