"use client";
// LIVE MODE: talking to the Neon database.
// - bootstrapAuth(): on page load, finds out who's signed in (Neon Auth), makes sure
//   they have a profile row, and loads their data into the local store.
// - syncAll(): (re)loads everything this person is allowed to see.
// - db*(): write one change to the database. The data layer (index.ts) updates the
//   screen first, then calls these. If a write fails, we reload from the database
//   so the screen always ends up matching what's really saved.
// Only used when the build has Neon URLs (see src/lib/neon.ts).
import { neon, neonEnabled } from "../neon";
import { clearKeys, readKey, writeKey } from "./store";
import type { Certificate, Course, Lesson, LessonProgress, Note, User } from "./types";

/* eslint-disable @typescript-eslint/no-explicit-any -- rows come back untyped from the Data API */

// ---------- Row <-> app shape ----------
type CourseRow = {
  slug: string; title: string; cover_title: string; summary: string; access_type: "free" | "members";
  is_published: boolean; cover_bg: string; cover_fg: string; cover_image?: string | null; sort_order: number;
};
type LessonRow = {
  id: string; course_slug: string; title: string; summary: string; duration_sec: number; video_url: string; sort_order: number;
};

function toCourse(r: CourseRow, lessons: LessonRow[]): Course {
  return {
    slug: r.slug, title: r.title, coverTitle: r.cover_title, summary: r.summary, accessType: r.access_type,
    isPublished: r.is_published, coverBg: r.cover_bg, coverFg: r.cover_fg, coverImage: r.cover_image ?? "",
    lessons: lessons
      .filter((l) => l.course_slug === r.slug)
      .sort((a, b) => a.sort_order - b.sort_order)
      .map((l, i) => ({
        id: l.id, courseSlug: l.course_slug, title: l.title, summary: l.summary, durationSec: l.duration_sec,
        videoKey: "", videoUrl: l.video_url, order: i + 1,
      })),
  };
}
function courseRow(c: Course, sortOrder: number): CourseRow {
  return {
    slug: c.slug, title: c.title, cover_title: c.coverTitle, summary: c.summary, access_type: c.accessType,
    is_published: c.isPublished, cover_bg: c.coverBg, cover_fg: c.coverFg, cover_image: c.coverImage ?? "", sort_order: sortOrder,
  };
}
function lessonRow(l: Lesson): LessonRow {
  return {
    id: l.id, course_slug: l.courseSlug, title: l.title, summary: l.summary, duration_sec: l.durationSec,
    video_url: l.videoUrl ?? "", sort_order: l.order,
  };
}

// ---------- Status the UI can show ----------
/** Memory-only flags: auth-ready (we know who's signed in), sync-error (last failed save). */
function setFlag(key: string, value: unknown) {
  writeKey(key, value, { persist: false });
}
function fail(what: string, error: unknown) {
  const msg = error && typeof error === "object" && "message" in error ? String((error as any).message) : String(error);
  console.error(`[db] ${what}:`, error);
  setFlag("sync-error", `Couldn't save (${what}). ${msg}`);
  void syncAll();
}
async function run(what: string, q: PromiseLike<{ error: unknown }>) {
  try {
    const { error } = await q;
    if (error) fail(what, error);
  } catch (e) {
    fail(what, e);
  }
}

// ---------- Auth ----------
function friendlyAuthError(e: unknown): string {
  const code = (e as any)?.code ?? "";
  const msg = String((e as any)?.message ?? "");
  if (code === "invalid_credentials" || /invalid (email|password)/i.test(msg)) return "That email and password don't match.";
  if (/already exists|already registered|user_already_exists/i.test(code + msg)) return "There's already an account with that email. Try signing in.";
  if (/password/i.test(msg) && /short|least/i.test(msg)) return "Password is too short (use at least 8 characters).";
  if (/failed to fetch|network|load failed/i.test(msg)) return "Couldn't reach the sign-in service. Check your internet connection and try again.";
  if (/origin|trusted/i.test(msg)) return "This website address isn't allowed to sign in yet. Add it as a trusted domain in Neon Auth settings.";
  return msg || "Something went wrong. Please try again.";
}

export async function realSignIn(email: string, password: string): Promise<string | null> {
  try {
    await neon().auth.signIn.email({ email: email.trim(), password });
    await bootstrapAuth();
    return null;
  } catch (e) {
    return friendlyAuthError(e);
  }
}
export async function realSignUp(name: string, email: string, password: string): Promise<string | null> {
  try {
    await neon().auth.signUp.email({ email: email.trim(), password, name: name.trim() || email.split("@")[0] });
    await bootstrapAuth();
    return null;
  } catch (e) {
    return friendlyAuthError(e);
  }
}
export async function realSignOut() {
  try {
    await neon().auth.signOut();
  } catch (e) {
    console.error("[auth] sign out", e);
  }
  clearKeys("live:");
  writeKey("session", null);
}

let booting: Promise<void> | null = null;
/** Who's signed in? Runs once per page load (and after sign-in). */
export function bootstrapAuth(): Promise<void> {
  if (!neonEnabled) {
    setFlag("auth-ready", true);
    return Promise.resolve();
  }
  booting = (async () => {
    try {
      const { data } = await neon().auth.getSession();
      const u = data?.user as { id: string; email: string; name?: string } | undefined;
      if (!u) {
        clearKeys("live:");
        writeKey("session", null);
        return;
      }
      // Different person than last time on this browser? Drop their cached data.
      const prev = readKey<User | null>("session", null);
      if (prev && prev.id !== u.id) clearKeys("live:");

      // Make sure this person has a profile row (new accounts start as students)
      const db = neon();
      type Profile = { email: string; name: string; role: "student" | "admin" };
      const found = await db.from("profiles").select("email,name,role").eq("user_id", u.id).maybeSingle();
      let prof = found.data as Profile | null;
      if (!prof) {
        const ins = await db.from("profiles").insert({ user_id: u.id, email: u.email, name: u.name ?? "" }).select("email,name,role").maybeSingle();
        if (ins.error) console.error("[db] create profile", ins.error);
        prof = (ins.data as Profile | null) ?? { email: u.email, name: u.name ?? "", role: "student" };
      }
      writeKey("session", { id: u.id, email: prof.email, name: prof.name || u.name || u.email, role: prof.role } satisfies User);
      await syncAll();
    } catch (e) {
      console.error("[auth] bootstrap", e);
      setFlag("sync-error", "Couldn't reach the database. Check your connection and reload.");
    } finally {
      setFlag("auth-ready", true);
    }
  })();
  return booting;
}

// ---------- Load everything this person may see ----------
export async function syncAll() {
  if (!neonEnabled) return;
  const me = readKey<User | null>("session", null);
  if (!me) return;
  const db = neon();
  const isAdmin = me.role === "admin";
  try {
    const [settings, courses, lessons, progress, notes, certs, access] = await Promise.all([
      db.from("site_settings").select("demo").eq("id", 1).maybeSingle(),
      db.from("courses").select("*").order("sort_order"),
      db.from("lessons").select("*").order("sort_order"),
      db.from("lesson_progress").select("*"),
      db.from("notes").select("*"),
      db.from("certificates").select("*"),
      db.from("course_access").select("user_id,course_slug"),
    ]);
    const firstError = [settings, courses, lessons, progress, notes, certs, access].find((r) => r.error)?.error;
    if (firstError) throw firstError;

    writeKey("settings", { demo: settings.data?.demo ?? true });
    const lessonRows = (lessons.data ?? []) as LessonRow[];
    writeKey("live:courses", ((courses.data ?? []) as CourseRow[]).map((c) => toCourse(c, lessonRows)));

    const myProgress: Record<string, LessonProgress> = {};
    const allDone: Record<string, Record<string, boolean>> = {};
    for (const p of (progress.data ?? []) as any[]) {
      (allDone[p.user_id] ??= {})[p.lesson_id] = !!p.completed_at;
      if (p.user_id === me.id)
        myProgress[p.lesson_id] = { lessonId: p.lesson_id, positionSec: p.position_sec, watchedPct: p.watched_pct, completedAt: p.completed_at };
    }
    writeKey("live:progress", myProgress);
    writeKey("live:all-progress", allDone);

    writeKey(
      "live:notes",
      ((notes.data ?? []) as any[]).map((n) => ({
        id: n.id, lessonId: n.lesson_id, courseSlug: n.course_slug, timestampSec: n.timestamp_sec, body: n.body, createdAt: n.created_at,
      })) satisfies Note[],
    );

    const sends: Record<string, number> = {};
    const mine: Certificate[] = [];
    for (const c of (certs.data ?? []) as any[]) {
      sends[`${c.user_id}:${c.course_slug}`] = Math.max(0, c.email_count - 1);
      if (c.user_id === me.id) mine.push({ courseSlug: c.course_slug, code: c.code, issuedAt: c.issued_at, emailCount: c.email_count });
    }
    writeKey("live:certificates", mine);
    writeKey("live:cert-sends", sends);

    const acc: Record<string, string[]> = {};
    for (const a of (access.data ?? []) as any[]) (acc[a.user_id] ??= []).push(a.course_slug);
    writeKey("live:access", acc);

    if (isAdmin) {
      const { data: people, error } = await db.from("profiles").select("user_id,email,name,role").order("created_at");
      if (error) throw error;
      writeKey(
        "live:learners",
        ((people ?? []) as any[]).map((p) => ({ id: p.user_id, email: p.email, name: p.name || p.email, role: p.role })) satisfies User[],
      );
    }
    setFlag("sync-error", null);
  } catch (e) {
    console.error("[db] sync", e);
    setFlag("sync-error", "Couldn't load from the database. Reload the page to try again.");
  }
}

// ---------- Writes ----------
export function dbSetDemo(demo: boolean) {
  return run("demo setting", neon().from("site_settings").update({ demo, updated_at: new Date().toISOString() }).eq("id", 1));
}
/** Save these courses (details + order). Lessons are saved separately. */
export function dbSaveCourses(list: Course[]) {
  const rows = list.map((c, i) => ({ ...courseRow(c, i), updated_at: new Date().toISOString() }));
  return run("course", neon().from("courses").upsert(rows, { onConflict: "slug" }));
}
export function dbDeleteCourse(slug: string) {
  return run("delete course", neon().from("courses").delete().eq("slug", slug));
}
export function dbSaveLessons(lessons: Lesson[]) {
  if (lessons.length === 0) return Promise.resolve();
  return run("lesson", neon().from("lessons").upsert(lessons.map(lessonRow), { onConflict: "id" }));
}
export function dbDeleteLesson(id: string) {
  return run("delete lesson", neon().from("lessons").delete().eq("id", id));
}
/** Replace all courses + lessons with a backup (admin import). */
export async function dbImport(list: Course[]) {
  const db = neon();
  const keep = list.map((c) => c.slug);
  const { data: existing } = await db.from("courses").select("slug");
  const remove = ((existing ?? []) as { slug: string }[]).map((r) => r.slug).filter((s) => !keep.includes(s));
  if (remove.length) await run("import (remove old)", db.from("courses").delete().in("slug", remove));
  await dbSaveCourses(list);
  await dbSaveLessons(list.flatMap((c) => c.lessons));
  await syncAll();
}
export function dbSaveProgress(p: LessonProgress, courseSlug: string) {
  return run(
    "progress",
    neon().from("lesson_progress").upsert(
      {
        lesson_id: p.lessonId, course_slug: courseSlug, position_sec: p.positionSec, watched_pct: p.watchedPct,
        completed_at: p.completedAt, updated_at: new Date().toISOString(),
      },
      { onConflict: "user_id,lesson_id" },
    ),
  );
}
export function dbAddNote(n: Note) {
  return run(
    "note",
    neon().from("notes").insert({ id: n.id, lesson_id: n.lessonId, course_slug: n.courseSlug, timestamp_sec: n.timestampSec, body: n.body }),
  );
}
export function dbDeleteNote(id: string) {
  return run("delete note", neon().from("notes").delete().eq("id", id));
}
export function dbAddCertificate(c: Certificate) {
  return run("certificate", neon().from("certificates").insert({ course_slug: c.courseSlug, code: c.code }));
}
export function dbSetAccess(userId: string, courseSlug: string, allowed: boolean) {
  const t = neon().from("course_access");
  return run("access", allowed ? t.insert({ user_id: userId, course_slug: courseSlug }) : t.delete().eq("user_id", userId).eq("course_slug", courseSlug));
}
export function dbSetCertificateSends(userId: string, courseSlug: string, emailCount: number) {
  return run(
    "certificate resend",
    neon().from("certificates").update({ email_count: emailCount }).eq("user_id", userId).eq("course_slug", courseSlug),
  );
}
