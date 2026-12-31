import type { Metadata, Viewport } from "next";
// Fonts are self-hosted from npm (@fontsource), so nothing is loaded from Google at runtime.
import "@fontsource/antonio/400.css";
import "@fontsource/antonio/600.css";
import "@fontsource/antonio/700.css";
import "@fontsource/outfit/300.css";
import "@fontsource/outfit/400.css";
import "@fontsource/outfit/500.css";
import "@fontsource/outfit/600.css";
import "@fontsource/crimson-text/400-italic.css";
import "./globals.css";
import { EnvBanner } from "@/components/EnvBanner";
import { AuthGate } from "@/components/AuthGate";

export const metadata: Metadata = {
  title: { default: "NLC GLR Resources", template: "%s · NLC GLR Resources" },
  description: "Free video courses from New Life Church.",
  robots: { index: false, follow: false }, // keep the demo out of search engines
};

export const viewport: Viewport = {
  themeColor: "#23201F",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="flex min-h-full flex-col bg-charcoal text-off">
        <EnvBanner />
        <AuthGate />
        {children}
      </body>
    </html>
  );
}
