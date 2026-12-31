"use client";
// Header used on every signed-in student page.
// Desktop: menu split left and right of the centered logo. Under 860px: hamburger + full-screen menu.
import Link from "next/link";
import { useState } from "react";
import { Logo } from "./Logo";
import { useSession } from "@/lib/data";

const left = [
  { href: "/#courses", label: "Courses" },
  { href: "/#how", label: "How it works" },
  { href: "/my-learning/#certificates", label: "Certificates" },
];

export function SiteHeader() {
  const user = useSession();
  const [open, setOpen] = useState(false);
  const initials = (user?.name ?? "")
    .split(" ")
    .map((p) => p[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  const right = [
    { href: "/my-learning/", label: "My Learning" },
    ...(user?.role === "admin" ? [{ href: "/admin/", label: "Admin" }] : []),
  ];

  return (
    <>
    <header className="sticky top-0 z-20 border-b border-off/10 bg-charcoal/95 backdrop-blur">
      <div className="mx-auto grid max-w-[1320px] grid-cols-[1fr_auto_1fr] items-center gap-6 px-5 py-4 md:px-8">
        <nav aria-label="Main left" className="hidden justify-end gap-6 whitespace-nowrap text-sm font-medium uppercase tracking-[2px] min-[860px]:flex xl:gap-10">
          {left.map((l) => (
            <Link key={l.href} href={l.href} className="hover:text-teal">{l.label}</Link>
          ))}
        </nav>
        <span className="min-[860px]:hidden" />

        <Link href="/" aria-label="NLC GLR Resources home" className="px-2">
          <Logo />
        </Link>

        <nav aria-label="Main right" className="hidden items-center justify-start gap-6 whitespace-nowrap text-sm font-medium uppercase tracking-[2px] min-[860px]:flex xl:gap-10">
          {right.map((l) => (
            <Link key={l.href} href={l.href} className="hover:text-teal">{l.label}</Link>
          ))}
          <Link href="/profile/" aria-label="Your profile" className="flex h-11 w-11 items-center justify-center rounded-full bg-navy text-sm tracking-normal">
            {initials || "ME"}
          </Link>
        </nav>

        <div className="flex justify-end min-[860px]:hidden">
          <button
            type="button"
            aria-label="Open menu"
            aria-expanded={open}
            onClick={() => setOpen(true)}
            className="flex h-12 w-12 items-center justify-center rounded-lg border border-off/25"
          >
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden><path d="M3 6h18M3 12h18M3 18h18" /></svg>
          </button>
        </div>
      </div>
    </header>

      {open && (
        <div role="dialog" aria-modal="true" aria-label="Menu" className="fixed inset-0 z-40 flex flex-col bg-navy px-5 pb-8 pt-4">
          <div className="flex justify-end">
            <button type="button" aria-label="Close menu" onClick={() => setOpen(false)} className="flex h-12 w-12 items-center justify-center rounded-lg border border-off/30">
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden><path d="M6 6l12 12M18 6L6 18" /></svg>
            </button>
          </div>
          <nav aria-label="Menu" className="mt-10 flex flex-col gap-2 font-display text-[54px] font-bold uppercase leading-[1.05]">
            {[...left, ...right, { href: "/profile/", label: "Profile" }].map((l) => (
              <Link key={l.href} href={l.href} onClick={() => setOpen(false)} className="hover:text-teal">{l.label}</Link>
            ))}
          </nav>
          <p className="kicker mt-auto text-center text-mist">A ministry of New Life Church</p>
        </div>
      )}
    </>
  );
}
