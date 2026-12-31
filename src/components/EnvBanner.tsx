"use client";
// Thin strip at the top of every page: which site you're on, and whether it's showing demo data.
import { neonEnabled, useSettings } from "@/lib/data";
import { useHydrated } from "@/lib/data/store";

export function EnvBanner() {
  const env = process.env.NEXT_PUBLIC_SITE_ENV;
  const { demo } = useSettings();
  const hydrated = useHydrated();
  const site = env === "prod" ? "Live site" : env === "dev" ? "DEV site" : "Local";
  const data = !hydrated ? "" : demo ? " · demo data (saved in this browser)" : neonEnabled ? " · real content (saved in the database)" : " · real content (saved in this browser)";
  return (
    <div className={`px-4 py-1.5 text-center text-xs font-medium tracking-wide ${env === "dev" ? "bg-[#8a5a00] text-off" : "bg-navy text-mist"}`}>
      {site}{data}
    </div>
  );
}
