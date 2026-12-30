import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getCourses, getLesson } from "@/lib/data/catalog";
import { LessonPlayer } from "./LessonPlayer";

// One page per lesson, built ahead of time.
export function generateStaticParams() {
  return getCourses().flatMap((c) => c.lessons.map((l) => ({ slug: c.slug, lesson: l.id })));
}
export const dynamicParams = false;

export async function generateMetadata({ params }: PageProps<"/learn/[slug]/[lesson]">): Promise<Metadata> {
  const { slug, lesson } = await params;
  return { title: getLesson(slug, lesson)?.title ?? "Lesson" };
}

export default async function LessonPage({ params }: PageProps<"/learn/[slug]/[lesson]">) {
  const { slug, lesson } = await params;
  if (!getLesson(slug, lesson)) notFound();
  return <LessonPlayer slug={slug} lessonId={lesson} />;
}
