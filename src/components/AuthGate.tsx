"use client";
// Runs once when any page loads: asks Neon who's signed in and loads their data.
// Also shows a small message if a save to the database fails.
import { useEffect } from "react";
import { bootstrapAuth, useSyncError } from "@/lib/data";

export function AuthGate() {
  const error = useSyncError();
  useEffect(() => {
    void bootstrapAuth();
  }, []);
  if (!error) return null;
  return (
    <div role="alert" className="fixed inset-x-3 bottom-3 z-50 mx-auto max-w-lg rounded-xl bg-[#B3261E] px-4 py-3 text-sm text-off shadow-2xl">
      {error}
    </div>
  );
}
