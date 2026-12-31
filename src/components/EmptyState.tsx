"use client";
// Shown when there's nothing to show yet (e.g. demo data is off and no courses were added).
import Link from "next/link";
import { useSession } from "@/lib/data";

export function EmptyState({ title, body }: { title: string; body: string }) {
  const user = useSession();
  return (
    <div className="flex flex-col items-center gap-4 rounded-[18px] border border-dashed border-off/20 px-6 py-16 text-center">
      <h2 className="display text-[40px]">{title}</h2>
      <p className="max-w-md text-mist">{body}</p>
      {user?.role === "admin" && (
        <Link href="/admin/courses/" className="btn mt-2 bg-teal text-charcoal">Add a course</Link>
      )}
    </div>
  );
}
