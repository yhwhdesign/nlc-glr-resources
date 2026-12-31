import Link from "next/link";
import { Logo } from "@/components/Logo";
import { RequireSignIn } from "@/components/RequireSignIn";
import { AdminNav } from "./AdminNav";
import { DemoToggle } from "./DemoToggle";

// Admin area: admins only. Sidebar + page content; stacks on a phone.
export default function AdminLayout({ children }: LayoutProps<"/admin">) {
  return (
    <RequireSignIn adminOnly>
      <div className="flex flex-1 flex-wrap bg-[#F4F3F1] text-charcoal">
        <aside className="flex max-w-full flex-[1_1_240px] flex-col gap-7 bg-charcoal px-4 py-6 text-off">
          <div className="flex items-center gap-3 px-1.5">
            <Logo size="sm" />
            <span className="rounded bg-teal px-2 py-1 text-[11px] font-semibold uppercase tracking-[2px] text-charcoal">Admin</span>
          </div>
          <AdminNav />
          <DemoToggle />
          <Link href="/" className="mt-auto text-sm uppercase tracking-[1.5px] text-mist hover:text-teal">← Back to site</Link>
        </aside>
        <div className="min-w-0 flex-[999_1_560px] px-5 pb-12 pt-8 md:px-9">{children}</div>
      </div>
    </RequireSignIn>
  );
}
