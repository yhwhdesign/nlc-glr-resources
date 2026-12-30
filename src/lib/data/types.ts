// Shapes shared by every page. These match the data model in project-state.md §9,
// so swapping the sample data for the real Neon database later doesn't change the pages.

export type Role = "student" | "admin";
export type AccessType = "free" | "members";

export interface Lesson {
  id: string;
  courseSlug: string;
  title: string;
  summary: string;
  durationSec: number;
  /** Path/key of the video file. Empty while we only have placeholders. */
  videoKey: string;
  order: number;
}

export interface Course {
  slug: string;
  title: string;
  /** Short title shown big on the cover tile */
  coverTitle: string;
  summary: string;
  accessType: AccessType;
  /** Tile colors until real cover images exist */
  coverBg: string;
  coverFg: string;
  lessons: Lesson[];
}

export interface User {
  id: string;
  name: string;
  email: string;
  role: Role;
}

export interface LessonProgress {
  lessonId: string;
  positionSec: number;
  watchedPct: number;
  completedAt: string | null;
}

export interface Note {
  id: string;
  lessonId: string;
  courseSlug: string;
  timestampSec: number;
  body: string;
  createdAt: string;
}

export interface Certificate {
  courseSlug: string;
  code: string;
  issuedAt: string;
  emailCount: number;
}
