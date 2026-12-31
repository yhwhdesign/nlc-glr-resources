"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

const items = [
  { href: "/admin/", label: "Learners" },
  { href: "/admin/courses/", label: "Courses & videos" },
];

export function AdminNav() {
  const path = usePathname();
  return (
    <nav aria-label="Admin" className="flex flex-col gap-1">
      {items.map((i) => {
        const active =
          path === i.href || path === i.href.slice(0, -1) || (i.href === "/admin/courses/" && path.startsWith("/admin/course"));
        return (
          <Link
            key={i.href}
            href={i.href}
            aria-current={active ? "page" : undefined}
            className={`flex h-11 items-center rounded-lg px-3.5 text-[15px] ${active ? "bg-teal/15 font-medium text-teal" : "text-mist hover:text-off"}`}
          >
            {i.label}
          </Link>
        );
      })}
    </nav>
  );
}
