"use client";
// The gate. Wraps every page except /welcome. No session -> send to /welcome.
// adminOnly -> students are sent home.
// With Neon connected, the database itself refuses data to anyone not signed in (RLS),
// so this screen check is just for a friendly redirect.
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { useHydrated } from "@/lib/data/store";
import { useAuthReady, useSession } from "@/lib/data";

export function RequireSignIn({ children, adminOnly = false }: { children: React.ReactNode; adminOnly?: boolean }) {
  const hydrated = useHydrated();
  const authReady = useAuthReady();
  const user = useSession();
  const router = useRouter();
  const allowed = !!user && (!adminOnly || user.role === "admin");

  useEffect(() => {
    if (!hydrated || !authReady) return;
    if (!user) router.replace("/welcome/");
    else if (adminOnly && user.role !== "admin") router.replace("/");
  }, [hydrated, authReady, user, adminOnly, router]);

  if (!hydrated || !authReady || !allowed) {
    return <div className="flex min-h-screen items-center justify-center text-mist" aria-busy="true">Loading…</div>;
  }
  return <>{children}</>;
}
