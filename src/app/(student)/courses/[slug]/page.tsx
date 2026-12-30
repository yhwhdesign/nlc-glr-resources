import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getCourse, getCourses } from "@/lib/data/catalog";
import { CourseDetail } from "./CourseDetail";

// One page per course, built ahead of time (static export needs the full list).
export function generateStaticParams() {
  return getCourses().map((c) => ({ slug: c.slug }));
}
export const dynamicParams = false;

export async function generateMetadata({ params }: PageProps<"/courses/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  return { title: getCourse(slug)?.title ?? "Course" };
}

export default async function CoursePage({ params }: PageProps<"/courses/[slug]">) {
  const { slug } = await params;
  if (!getCourse(slug)) notFound();
  return <CourseDetail slug={slug} />;
}
