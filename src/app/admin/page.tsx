"use client";
// ADMIN · LEARNERS. One row per learner: a lock per members course (click to give/remove
// access), their progress, and certificate send/resend.
import Link from "next/link";
import { sendCertificate, toggleAccess, useAccess, useAllCourses, useCertificateSends, useLearnerProgress, useLearners } from "@/lib/data";

export default function AdminLearnersPage() {
  const { learners, isSample, onlyMe } = useLearners();
  const learnerProgress = useLearnerProgress();
  const courses = useAllCourses();
  const lockable = courses.filter((c) => c.accessType === "members");
  const access = useAccess();
  const sends = useCertificateSends();
  const featured = courses[0];

  if (!featured) {
    return (
      <main className="flex flex-col gap-6">
        <h1 className="display text-[46px]">Learners</h1>
        <div className="rounded-[14px] border border-dashed border-[#B9B4B1] bg-white p-10 text-center">
          <p className="text-lg font-medium">No courses yet</p>
          <p className="mt-1 text-muted">Add a course first; learner progress shows up here once people start watching.</p>
          <Link href="/admin/courses/" className="btn mt-5 bg-teal text-charcoal">Add a course</Link>
        </div>
      </main>
    );
  }

  const completed = learners.filter((u) => learnerProgress(u.id, featured) === 100).length;
  const watching = learners.filter((u) => {
    const p = learnerProgress(u.id, featured);
    return p > 0 && p < 100;
  }).length;

  return (
    <main className="flex flex-col gap-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="display text-[46px]">Learners</h1>
          <p className="mt-1.5 text-[15px] text-muted">
            Free courses are open to everyone. Click a lock to give or remove access to a members course.
          </p>
        </div>
        <span className="rounded-full border border-dashed border-[#B9B4B1] px-2.5 py-1.5 text-xs uppercase tracking-[1px] text-muted">{isSample ? "Sample data" : "Live data"}</span>
      </div>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {([
          [learners.length, "Learners"],
          [watching, `In progress · ${featured.coverTitle}`],
          [completed, `Completed · ${featured.coverTitle}`],
          [Object.values(sends).reduce((a, b) => a + b, 0), "Certificates sent (this session)"],
        ] as [number, string][]).map(([v, l]) => (
          <div key={l} className="flex flex-col gap-1.5 rounded-[14px] border border-[#E9E7E4] bg-white px-5 py-4">
            <span className="text-[13px] uppercase tracking-[1px] text-muted">{l}</span>
            <span className="font-display text-[40px] font-semibold leading-none">{v}</span>
          </div>
        ))}
      </div>

      {onlyMe && (
        <p className="rounded-lg bg-[#EAF4F7] px-4 py-3 text-sm text-teal-dark">
          This build isn&apos;t connected to the database, so it shows only you. Connect Neon to see everyone who signs up.
        </p>
      )}
      {!isSample && !onlyMe && (
        <p className="rounded-lg bg-[#EAF4F7] px-4 py-3 text-sm text-teal-dark">
          Everyone who has created an account. &quot;Resend&quot; logs the request; certificate emails start once the site has a server.
        </p>
      )}

      <div className="overflow-x-auto">
        <table className="w-full min-w-[900px] border-separate border-spacing-0 overflow-hidden rounded-[14px] border border-[#E9E7E4] bg-white text-[15px]">
          <thead>
            <tr className="bg-[#FAF9F7] text-left text-xs font-semibold uppercase tracking-[1px] text-muted">
              <th scope="col" className="border-b border-[#EFEDEA] px-4 py-3">Learner</th>
              {lockable.map((c) => (
                <th key={c.slug} scope="col" className="border-b border-[#EFEDEA] px-4 py-3 text-center">{c.title}</th>
              ))}
              <th scope="col" className="border-b border-[#EFEDEA] px-4 py-3">{featured.coverTitle} progress</th>
              <th scope="col" className="border-b border-[#EFEDEA] px-4 py-3">Certificate</th>
            </tr>
          </thead>
          <tbody>
            {learners.map((u) => {
              const pct = learnerProgress(u.id, featured);
              const sent = sends[`${u.id}:${featured.slug}`] ?? 0;
              return (
                <tr key={u.id}>
                  <th scope="row" className="border-b border-[#EFEDEA] px-4 py-3 text-left font-normal">
                    <div className="flex items-center gap-3">
                      <span className="flex h-9 w-9 items-center justify-center rounded-full bg-navy text-[13px] font-semibold text-off">
                        {u.name.split(" ").map((p) => p[0]).join("")}
                      </span>
                      <span className="flex flex-col">
                        <span className="font-medium">{u.name}</span>
                        <span className="text-[13px] text-muted">{u.email}</span>
                      </span>
                    </div>
                  </th>
                  {lockable.map((c) => {
                    const on = (access[u.id] ?? []).includes(c.slug);
                    return (
                      <td key={c.slug} className="border-b border-[#EFEDEA] px-4 py-3 text-center">
                        <button
                          type="button"
                          onClick={() => toggleAccess(u.id, c.slug)}
                          aria-pressed={on}
                          aria-label={`${on ? "Remove" : "Give"} ${c.title} access for ${u.name}`}
                          className={`inline-flex h-11 w-11 items-center justify-center rounded-[10px] border ${on ? "border-navy bg-navy text-off" : "border-mist bg-white text-[#8A8381]"}`}
                        >
                          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                            <rect x="4" y="11" width="16" height="10" rx="2" />
                            <path d={on ? "M8 11V7a4 4 0 0 1 7.5-2" : "M8 11V7a4 4 0 0 1 8 0v4"} />
                          </svg>
                        </button>
                      </td>
                    );
                  })}
                  <td className="border-b border-[#EFEDEA] px-4 py-3">
                    <div className="flex flex-col gap-1.5">
                      <div className="flex justify-between text-[13px]">
                        <span>{pct === 100 ? "Completed" : pct > 0 ? "In progress" : "Not started"}</span>
                        <span className="text-muted">{pct}%</span>
                      </div>
                      <div className="h-1.5 rounded-full bg-[#E9E7E4]">
                        <div className="h-full rounded-full bg-teal-dark" style={{ width: `${pct}%` }} />
                      </div>
                    </div>
                  </td>
                  <td className="border-b border-[#EFEDEA] px-4 py-3">
                    {pct === 100 ? (
                      <div className="flex items-center gap-2.5">
                        <span className="text-[13px] font-medium text-teal-dark">{sent > 0 ? `Sent ×${sent + 1}` : "Sent"}</span>
                        <button type="button" onClick={() => sendCertificate(u.id, featured.slug)} className="h-9 rounded-lg border border-mist bg-white px-3 text-[13px]">
                          Resend
                        </button>
                      </div>
                    ) : (
                      <span className="text-[13px] text-muted">—</span>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </main>
  );
}
