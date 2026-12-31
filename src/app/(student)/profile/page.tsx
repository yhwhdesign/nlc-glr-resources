"use client";
// PROFILE. Who you're signed in as, sign out, and clear everything saved in this browser.
import { useRouter } from "next/navigation";
import { useState } from "react";
import { resetDemo, signOut, useSession } from "@/lib/data";

export default function ProfilePage() {
  const user = useSession();
  const router = useRouter();
  const [confirm, setConfirm] = useState(false);

  return (
    <main className="mx-auto w-full max-w-xl px-5 pb-20 pt-12">
      <p className="kicker mb-2">Your account</p>
      <h1 className="display text-[56px]">Profile</h1>
      <dl className="mt-8 flex flex-col gap-4 rounded-[18px] bg-card p-6">
        <div><dt className="text-xs uppercase tracking-[1.5px] text-mist">Name</dt><dd className="text-lg">{user?.name}</dd></div>
        <div><dt className="text-xs uppercase tracking-[1.5px] text-mist">Email</dt><dd className="text-lg">{user?.email}</dd></div>
        <div><dt className="text-xs uppercase tracking-[1.5px] text-mist">Role</dt><dd className="text-lg capitalize">{user?.role}</dd></div>
      </dl>
      <div className="mt-8 flex flex-wrap gap-3">
        <button type="button" className="btn bg-teal text-charcoal" onClick={async () => { await signOut(); router.replace("/welcome/"); }}>
          Sign out
        </button>
        <button
          type="button"
          className={`btn ${confirm ? "bg-[#B3261E] text-off" : "border border-off/35"}`}
          onClick={() => {
            if (!confirm) return setConfirm(true);
            resetDemo();
            router.replace("/welcome/");
          }}
        >
          {confirm ? "Click again to erase everything" : "Clear all saved data"}
        </button>
      </div>
      <p className="mt-4 text-sm text-mist">
        Erases everything this site saved in this browser (demo progress and notes, and any courses entered in admin
        while the site isn&apos;t connected to the database). Content saved in the database is not affected.
      </p>
    </main>
  );
}
