"use client";
// Thin strip at the top of every page: which site you're on, and whether it's showing demo data.
import { useSettings } from "@/lib/data";
import { useHydrated } from "@/lib/data/store";

export function EnvBanner() {
  const env = process.env.NEXT_PUBLIC_SITE_ENV;
  const { demo } = useSettings();
  const hydrated = useHydrated();
  const site = env === "prod" ? "Live site" : env === "dev" ? "DEV site" : "Local";
  const data = !hydrated ? "" : demo ? " · demo data" : " · real content";
  return (
    <div className={`px-4 py-1.5 text-center text-xs font-medium tracking-wide ${env === "dev" ? "bg-[#8a5a00] text-off" : "bg-navy text-mist"}`}>
      {site}{data} · saved in this browser until the site has a database
    </div>
  );
}
