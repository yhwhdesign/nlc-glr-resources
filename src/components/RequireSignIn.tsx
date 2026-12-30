"use client";
// The gate. Wraps every page except /welcome. No session -> send to /welcome.
// adminOnly -> students are sent home.
// On real hosting this check moves to the server (Better Auth), so it can't be bypassed.
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { useHydrated } from "@/lib/data/store";
import { useSession } from "@/lib/data";

export function RequireSignIn({ children, adminOnly = false }: { children: React.ReactNode; adminOnly?: boolean }) {
  const hydrated = useHydrated();
  const user = useSession();
  const router = useRouter();
  const allowed = !!user && (!adminOnly || user.role === "admin");

  useEffect(() => {
    if (!hydrated) return;
    if (!user) router.replace("/welcome/");
    else if (adminOnly && user.role !== "admin") router.replace("/");
  }, [hydrated, user, adminOnly, router]);

  if (!hydrated || !allowed) {
    return <div className="flex min-h-screen items-center justify-center text-mist" aria-busy="true">Loading…</div>;
  }
  return <>{children}</>;
}
