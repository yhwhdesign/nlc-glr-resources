import { RequireSignIn } from "@/components/RequireSignIn";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";

// Every student page: must be signed in, gets the header and footer.
export default function StudentLayout({ children }: { children: React.ReactNode }) {
  return (
    <RequireSignIn>
      <SiteHeader />
      <div className="flex-1">{children}</div>
      <SiteFooter />
    </RequireSignIn>
  );
}
