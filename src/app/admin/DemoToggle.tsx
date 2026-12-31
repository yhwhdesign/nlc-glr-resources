"use client";
// "Demo data" switch in the admin sidebar.
// ON  = sample courses and learners (for showing the site).
// OFF = the real site: empty until an admin adds courses on /admin/courses.
import { setDemoMode, useSettings } from "@/lib/data";

export function DemoToggle() {
  const { demo } = useSettings();
  return (
    <div className="rounded-xl border border-off/10 bg-off/5 p-3.5">
      <div className="flex items-center justify-between gap-3">
        <span id="demo-label" className="text-sm font-medium">Demo data</span>
        <button
          type="button"
          role="switch"
          aria-checked={demo}
          aria-labelledby="demo-label"
          onClick={() => setDemoMode(!demo)}
          className={`relative h-8 w-14 flex-none rounded-full transition-colors ${demo ? "bg-teal" : "bg-off/25"}`}
        >
          <span className={`absolute top-1 h-6 w-6 rounded-full bg-off shadow transition-all ${demo ? "left-7" : "left-1"}`} />
          <span className="sr-only">{demo ? "On" : "Off"}</span>
        </button>
      </div>
      <p className="mt-2 text-xs leading-snug text-mist">
        {demo
          ? "On: the site shows sample courses and learners."
          : "Off: the site shows only courses you add under Courses & videos."}
      </p>
    </div>
  );
}
