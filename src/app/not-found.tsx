import Link from "next/link";
import { Logo } from "@/components/Logo";

export default function NotFound() {
  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-6 px-6 py-24 text-center">
      <Logo />
      <h1 className="display text-[56px]">Page not found</h1>
      <Link href="/" className="btn bg-teal text-charcoal">Go home</Link>
    </main>
  );
}
