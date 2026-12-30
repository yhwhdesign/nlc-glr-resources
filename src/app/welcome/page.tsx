import type { Metadata } from "next";
import { Logo } from "@/components/Logo";
import { WelcomeForm } from "./WelcomeForm";

export const metadata: Metadata = { title: "Welcome" };

// THE GATE. Everyone lands here first. Signing in sends you to the home page.
export default function WelcomePage() {
  return (
    <main className="relative flex flex-1 flex-col overflow-hidden">
      {/* Campus photo goes in public/campus.jpg; the charcoal layer keeps it faint. */}
      <div
        aria-hidden
        className="absolute inset-0 bg-card-2 bg-cover bg-center"
        style={{ backgroundImage: `url(${process.env.NEXT_PUBLIC_BASE_PATH}/campus.jpg)` }}
      />
      <div aria-hidden className="absolute inset-0 bg-charcoal/90" />
      <div aria-hidden className="absolute inset-x-0 bottom-0 h-[45%] bg-gradient-to-t from-navy/55 to-transparent" />

      <div className="relative flex flex-1 flex-col items-center px-6 pb-8 pt-14">
        <div className="origin-top scale-[0.78] sm:scale-100">
          <Logo size="lg" />
        </div>
        <p className="kicker mt-6 text-center text-lg sm:mt-9">Free video courses from New Life Church</p>
        <h1 className="display mt-2.5 text-center text-[44px] sm:text-[64px]">
          Grow in faith. <span className="text-teal">Learn</span> at your pace.
        </h1>
        <WelcomeForm />
        <p className="mt-auto pt-10 text-center text-[13px] uppercase tracking-[1px] text-mist">
          © {new Date().getFullYear()} New Life Church
        </p>
      </div>
    </main>
  );
}
