import Link from "next/link";
import { formatDuration, getCourses } from "@/lib/data/catalog";

// ADMIN · COURSES & VIDEOS. Lists courses and lessons. Creating, editing and uploading
// need the backend (Phase 3), so those buttons are disabled on GitHub Pages.
export default function AdminCoursesPage() {
  const courses = getCourses();
  return (
    <main className="flex flex-col gap-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="display text-[46px]">Courses &amp; videos</h1>
          <p className="mt-1.5 text-[15px] text-muted">Uploading and editing turn on once the site has a backend (Phase 3).</p>
        </div>
        <button type="button" disabled className="btn bg-teal text-charcoal opacity-50" title="Needs the backend (Phase 3)">
          + New course
        </button>
      </div>
      <div className="flex flex-col gap-4">
        {courses.map((c) => (
          <section key={c.slug} className="overflow-hidden rounded-[14px] border border-[#E9E7E4] bg-white">
            <div className="flex flex-wrap items-center gap-4 p-4">
              <span className="display flex h-16 w-24 items-end rounded-[10px] p-2 text-[15px]" style={{ background: c.coverBg, color: c.coverFg }}>{c.coverTitle}</span>
              <div className="flex flex-1 flex-col">
                <h2 className="text-lg font-semibold">{c.title}</h2>
                <span className="text-[13px] text-muted">
                  {c.lessons.length} lessons · {formatDuration(c.lessons.reduce((s, l) => s + l.durationSec, 0))} · {c.accessType === "free" ? "Free" : "Members"}
                </span>
              </div>
              <Link href={`/courses/${c.slug}/`} className="text-sm font-medium text-teal-dark underline">View as student</Link>
            </div>
            <ol className="border-t border-[#EFEDEA]">
              {c.lessons.map((l) => (
                <li key={l.id} className="flex items-center justify-between gap-3 border-b border-[#F2F0EE] px-4 py-2.5 text-[14px] last:border-b-0">
                  <span>{l.order}. {l.title}</span>
                  <span className="text-muted">{l.videoKey ? "Video uploaded" : "No video yet"} · {Math.round(l.durationSec / 60)} min</span>
                </li>
              ))}
            </ol>
          </section>
        ))}
      </div>
    </main>
  );
}
