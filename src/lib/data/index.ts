"use client";
// THE DATA LAYER. Every page gets and saves data through this file — never directly.
//
// Today (GitHub Pages, no server): courses come from ./sample.ts and everything a
// person does (sign-in, progress, notes, access, certificates) is kept in their
// browser by ./store.ts.
// Later (real hosting): these functions call the backend API, which talks to Neon.
// Same function names, same return shapes -> the pages don't change.
// See docs/ARCHITECTURE.md for the full map.

import { sampleAccess, sampleProgress, sampleUsers } from "./sample";
import { getCourse } from "./catalog";
export * from "./catalog";
import { readKey, useStored, writeKey, clearAll } from "./store";
import type { Certificate, Course, Lesson, LessonProgress, Note, User } from "./types";

export type { Certificate, Course, Lesson, LessonProgress, Note, User } from "./types";

// Stable empty values (React needs the same object between renders)
const NO_USER: User | null = null;
const NO_PROGRESS: Record<string, LessonProgress> = {};
const NO_NOTES: Note[] = [];
const NO_CERTS: Certificate[] = [];
const NO_SENDS: Record<string, number> = {};

/** A lesson counts as complete at this share watched (project-state.md §9). */
export const COMPLETE_AT_PCT = 90;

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
/** Wipes everything this demo saved in the browser. */
export function resetDemo() {
  clearAll();
}

// ---------- Access (the admin lock icons; the paywall later) ----------
export function useAccess(): Record<string, string[]> {
  return useStored("access", sampleAccess);
}
export function toggleAccess(userId: string, courseSlug: string) {
  const all = readKey("access", sampleAccess);
  const mine = all[userId] ?? [];
  const next = mine.includes(courseSlug) ? mine.filter((s) => s !== courseSlug) : [...mine, courseSlug];
  writeKey("access", { ...all, [userId]: next });
}
export function canWatch(course: Course, user: User | null, access: Record<string, string[]>): boolean {
  if (!user) return false;
  if (course.accessType === "free" || user.role === "admin") return true;
  return (access[user.id] ?? []).includes(course.slug);
}

// ---------- Progress ----------
export function useProgress(): Record<string, LessonProgress> {
  return useStored("progress", NO_PROGRESS);
}
export function saveProgress(lesson: Lesson, positionSec: number) {
  const all = readKey("progress", NO_PROGRESS);
  const prev = all[lesson.id];
  const pct = Math.min(100, Math.round((positionSec / lesson.durationSec) * 100));
  const watchedPct = Math.max(prev?.watchedPct ?? 0, pct);
  const completedAt = prev?.completedAt ?? (watchedPct >= COMPLETE_AT_PCT ? new Date().toISOString() : null);
  writeKey("progress", { ...all, [lesson.id]: { lessonId: lesson.id, positionSec, watchedPct, completedAt } });
  if (completedAt && !prev?.completedAt) checkCourseComplete(lesson.courseSlug);
}
export function markComplete(lesson: Lesson) {
  const all = readKey("progress", NO_PROGRESS);
  const prev = all[lesson.id];
  writeKey("progress", {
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
  const done = course.lessons.filter((l) => progress[l.id]?.completedAt).length;
  const started = course.lessons.some((l) => progress[l.id]);
  const resume =
    course.lessons.find((l) => progress[l.id] && !progress[l.id].completedAt) ??
    course.lessons.find((l) => !progress[l.id]?.completedAt) ??
    course.lessons[0];
  return { done, total: course.lessons.length, pct: Math.round((done / course.lessons.length) * 100), started, resume };
}

// ---------- Certificates ----------
export function useCertificates(): Certificate[] {
  return useStored("certificates", NO_CERTS);
}
function checkCourseComplete(courseSlug: string) {
  const course = getCourse(courseSlug);
  if (!course) return;
  const progress = readKey("progress", NO_PROGRESS);
  if (!course.lessons.every((l) => progress[l.id]?.completedAt)) return;
  const certs = readKey("certificates", NO_CERTS);
  if (certs.some((c) => c.courseSlug === courseSlug)) return;
  const code = `GLR-${courseSlug.slice(0, 3).toUpperCase()}-${Math.random().toString(36).slice(2, 7).toUpperCase()}`;
  // Real version: create the PDF, store it, and email it through Resend.
  writeKey("certificates", [...certs, { courseSlug, code, issuedAt: new Date().toISOString(), emailCount: 1 }]);
}
/** Admin "send / resend certificate" — counts sends for the sample learners. */
export function useCertificateSends(): Record<string, number> {
  return useStored("cert-sends", NO_SENDS);
}
export function sendCertificate(userId: string, courseSlug: string) {
  const all = readKey("cert-sends", NO_SENDS);
  const key = `${userId}:${courseSlug}`;
  writeKey("cert-sends", { ...all, [key]: (all[key] ?? 0) + 1 });
}

// ---------- Notes ----------
export function useNotes(): Note[] {
  return useStored("notes", NO_NOTES);
}
export function addNote(lesson: Lesson, timestampSec: number, body: string) {
  const notes = readKey("notes", NO_NOTES);
  const note: Note = {
    id: Math.random().toString(36).slice(2),
    lessonId: lesson.id,
    courseSlug: lesson.courseSlug,
    timestampSec: Math.floor(timestampSec),
    body: body.trim(),
    createdAt: new Date().toISOString(),
  };
  writeKey("notes", [...notes, note]);
}
export function deleteNote(id: string) {
  writeKey("notes", readKey("notes", NO_NOTES).filter((n) => n.id !== id));
}

// ---------- Admin views (sample learners) ----------
export function getLearners(): User[] {
  return sampleUsers;
}
export function getLearnerProgress(userId: string, courseSlug: string): number {
  return sampleProgress[userId]?.[courseSlug] ?? 0;
}

