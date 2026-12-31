// SAMPLE DATA ONLY. Placeholder courses and people for the GitHub Pages demo.
// Real NLC courses and videos are never committed here (the repo may be public).
import type { Course, Lesson, User } from "./types";

function lessons(courseSlug: string, items: [string, number][]): Lesson[] {
  return items.map(([title, minutes], i) => ({
    id: `${courseSlug}-${i + 1}`,
    courseSlug,
    title,
    summary: "[Lesson summary written by the admin.] What this lesson covers and anything to download.",
    durationSec: minutes * 60,
    videoKey: "",
    order: i + 1,
  }));
}

export const courses: Course[] = [
  {
    slug: "foundations",
    title: "Foundations of Faith",
    coverTitle: "Foundations",
    summary: "[Course summary.] The starting point for following Jesus and finding your place at NLC.",
    accessType: "free",
    isPublished: true,
    coverBg: "#0D2E49",
    coverFg: "#F7F7F7",
    lessons: lessons("foundations", [
      ["Welcome", 6], ["Who is God?", 12], ["Grace", 10], ["Prayer: talking with God", 11],
      ["Reading the Bible", 14], ["Church family", 9], ["Serving", 13], ["Next steps", 8],
    ]),
  },
  {
    slug: "life-groups-101",
    title: "Life Groups 101",
    coverTitle: "Life Groups 101",
    summary: "[Course summary.] How Life Groups work and how to host one well.",
    accessType: "free",
    isPublished: true,
    coverBg: "#61A9BC",
    coverFg: "#23201F",
    lessons: lessons("life-groups-101", [
      ["Why groups?", 8], ["Hosting well", 11], ["Good questions", 10], ["Caring for people", 12], ["Multiplying", 9],
    ]),
  },
  {
    slug: "serving-well",
    title: "Serving Well",
    coverTitle: "Serving Well",
    summary: "[Course summary.] Finding where you fit on a team.",
    accessType: "free",
    isPublished: true,
    coverBg: "#3A3534",
    coverFg: "#F7F7F7",
    lessons: lessons("serving-well", [
      ["Made to serve", 9], ["Gifts", 12], ["Teams", 10], ["Hospitality", 11], ["Excellence", 10], ["Rhythms", 8],
    ]),
  },
  {
    slug: "lead-like-jesus",
    title: "Lead Like Jesus",
    coverTitle: "Lead Like Jesus",
    summary: "[Course summary.] Leadership the way Jesus did it.",
    accessType: "members",
    isPublished: true,
    coverBg: "#2F6F82",
    coverFg: "#F7F7F7",
    lessons: lessons("lead-like-jesus", [
      ["Servant first", 13], ["Character", 14], ["Vision", 12], ["Developing others", 15],
    ]),
  },
];

// Sample learners shown in the admin area
export const sampleUsers: User[] = [
  { id: "u1", name: "Maria Lopez", email: "maria@example.com", role: "student" },
  { id: "u2", name: "James Carter", email: "james@example.com", role: "student" },
  { id: "u3", name: "Aisha Brown", email: "aisha@example.com", role: "student" },
  { id: "u4", name: "Daniel Kim", email: "daniel@example.com", role: "student" },
  { id: "u5", name: "Ruth Nelson", email: "ruth@example.com", role: "student" },
];

// Sample progress for the admin views: user id -> course slug -> percent complete
export const sampleProgress: Record<string, Record<string, number>> = {
  u1: { foundations: 100, "life-groups-101": 40 },
  u2: { foundations: 62 },
  u3: { foundations: 25, "serving-well": 100 },
  u4: { foundations: 100, "lead-like-jesus": 10 },
  u5: {},
};

// Members-only course access for sample learners (free courses need no entry)
export const sampleAccess: Record<string, string[]> = {
  u1: ["lead-like-jesus"],
  u4: ["lead-like-jesus"],
};
