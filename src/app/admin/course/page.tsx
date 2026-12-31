import type { Metadata } from "next";
import { Suspense } from "react";
import { CourseEditor } from "./CourseEditor";

export const metadata: Metadata = { title: "Edit course" };

// /admin/course/?c=<course-slug>
export default function EditCoursePage() {
  return (
    <Suspense fallback={<p className="text-muted">Loading…</p>}>
      <CourseEditor />
    </Suspense>
  );
}
