import type { Metadata } from "next";
import { Suspense } from "react";
import { LessonPlayer } from "./LessonPlayer";

export const metadata: Metadata = { title: "Lesson" };

// /lesson/?c=<course-slug>&l=<lesson-id>
export default function LessonPage() {
  return (
    <Suspense fallback={<p className="px-6 py-24 text-center text-mist">Loading…</p>}>
      <LessonPlayer />
    </Suspense>
  );
}
