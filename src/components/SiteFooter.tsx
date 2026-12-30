import Link from "next/link";
import { Logo } from "./Logo";

export function SiteFooter() {
  return (
    <footer className="mx-auto flex max-w-[1320px] flex-wrap items-center justify-between gap-7 px-5 pb-10 pt-14 text-sm text-mist md:px-8">
      <Logo size="sm" />
      <nav aria-label="Footer" className="flex flex-wrap gap-7 text-[13px] uppercase tracking-[1.5px]">
        <Link href="/#courses" className="hover:text-teal">Courses</Link>
        <Link href="/my-learning/" className="hover:text-teal">My Learning</Link>
        <Link href="/profile/" className="hover:text-teal">Profile</Link>
      </nav>
      <span>© {new Date().getFullYear()} New Life Church</span>
    </footer>
  );
}
