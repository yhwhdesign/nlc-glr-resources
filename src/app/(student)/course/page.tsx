import type { Metadata } from "next";
import { Suspense } from "react";
import { CourseDetail } from "./CourseDetail";

export const metadata: Metadata = { title: "Course" };

// /course/?c=<course-slug>
// One page serves every course (the course comes from the ?c= part of the address),
// so courses an admin adds work without rebuilding the site.
export default function CoursePage() {
  return (
    <Suspense fallback={<p className="px-6 py-24 text-center text-mist">Loading…</p>}>
      <CourseDetail />
    </Suspense>
  );
}
