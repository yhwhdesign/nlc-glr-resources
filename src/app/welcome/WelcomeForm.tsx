"use client";
// Sign in / create account card.
// - Connected to Neon: real accounts (email + password) through Neon Auth.
// - Not connected (local dev without .env.local): demo sign-in, nothing leaves the browser.
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { neonEnabled, realSignIn, realSignUp, signIn, useAuthReady, useSession } from "@/lib/data";

const field = "h-12 rounded-lg border border-off/20 bg-off/5 px-3.5 text-base text-off";
const label = "text-[13px] uppercase tracking-[1px] text-mist";

export function WelcomeForm() {
  const router = useRouter();
  const user = useSession();
  const authReady = useAuthReady();
  const [mode, setMode] = useState<"in" | "up">("in");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [asAdmin, setAsAdmin] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Already signed in? Go straight in.
  useEffect(() => {
    if (authReady && user) router.replace(user.role === "admin" ? "/admin/" : "/");
  }, [authReady, user, router]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (!neonEnabled) {
      signIn(name, email, asAdmin);
      router.push(asAdmin ? "/admin/" : "/");
      return;
    }
    setBusy(true);
    const err = mode === "in" ? await realSignIn(email, password) : await realSignUp(name, email, password);
    setBusy(false);
    if (err) setError(err);
    // On success the effect above sends them in.
  }

  const tab = (m: "in" | "up", text: string) => (
    <button
      type="button"
      role="tab"
      aria-selected={mode === m}
      onClick={() => {
        setMode(m);
        setError(null);
      }}
      className={`h-11 rounded-md text-sm font-semibold uppercase tracking-[1.5px] ${mode === m ? "bg-teal text-charcoal" : "text-mist"}`}
    >
      {text}
    </button>
  );

  return (
    <div className="mt-10 w-full max-w-[440px] rounded-[18px] border border-off/15 bg-charcoal/80 p-7 shadow-2xl">
      <div role="tablist" aria-label="Account" className="mb-6 grid grid-cols-2 gap-1.5 rounded-[10px] bg-off/5 p-1.5">
        {tab("in", "Sign in")}
        {tab("up", "Create account")}
      </div>
      <form onSubmit={submit} className="flex flex-col gap-4">
        {mode === "up" && (
          <div className="flex flex-col gap-2">
            <label htmlFor="w-name" className={label}>Full name</label>
            <input id="w-name" className={field} autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} required />
          </div>
        )}
        <div className="flex flex-col gap-2">
          <label htmlFor="w-email" className={label}>Email</label>
          <input id="w-email" type="email" className={field} autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
        </div>
        <div className="flex flex-col gap-2">
          <label htmlFor="w-pass" className={label}>Password</label>
          <input
            id="w-pass"
            type="password"
            className={field}
            autoComplete={mode === "in" ? "current-password" : "new-password"}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            minLength={neonEnabled ? 8 : undefined}
            required={neonEnabled}
          />
          {neonEnabled && mode === "up" && <span className="text-xs text-mist">At least 8 characters.</span>}
        </div>
        {!neonEnabled && (
          <label className="flex items-center gap-3 text-sm text-mist">
            <input type="checkbox" checked={asAdmin} onChange={(e) => setAsAdmin(e.target.checked)} className="h-5 w-5 accent-teal" />
            Sign in as an admin (demo)
          </label>
        )}
        {error && <p role="alert" className="rounded-lg bg-[#B3261E]/20 px-3 py-2 text-sm text-off">{error}</p>}
        <button type="submit" disabled={busy} className="btn mt-1 h-[52px] bg-teal text-charcoal disabled:opacity-60">
          {busy ? "One moment…" : mode === "in" ? "Sign in" : "Create free account"}
        </button>
      </form>
      <p className="mt-4 text-center text-xs leading-relaxed text-mist">
        {neonEnabled
          ? "Your progress and notes are saved to your account."
          : "Demo mode: don't use a real password. Nothing you type leaves this browser."}
      </p>
    </div>
  );
}
