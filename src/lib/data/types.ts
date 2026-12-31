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
  /** Path/key of the video file once uploads exist (R2). Empty for now. */
  videoKey: string;
  /** Direct link to an .mp4 the admin pasted in. Empty = stand-in player. */
  videoUrl?: string;
  order: number;
}

export interface Course {
  slug: string;
  title: string;
  /** Short title shown big on the cover tile */
  coverTitle: string;
  summary: string;
  accessType: AccessType;
  /** Only published courses show to students */
  isPublished: boolean;
  /** Tile colors until real cover images exist */
  coverBg: string;
  coverFg: string;
  /** Uploaded cover picture (4:3). When set it replaces the color tile. */
  coverImage?: string;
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

export interface SiteSettings {
  /** true = sample courses and learners (demo). false = only content entered in admin. */
  demo: boolean;
}
