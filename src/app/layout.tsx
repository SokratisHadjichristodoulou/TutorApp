import type { Metadata, Viewport } from "next";
import { Hanken_Grotesk, Sofia_Sans_Condensed } from "next/font/google";
import type { CSSProperties } from "react";
import { Toaster } from "sonner";
import "./globals.css";

const hanken = Hanken_Grotesk({
  variable: "--font-hanken",
  subsets: ["latin", "latin-ext"],
  display: "swap",
});

const sofia = Sofia_Sans_Condensed({
  variable: "--font-sofia",
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = {
  title: { default: "TutorApp", template: "%s · TutorApp" },
  description:
    "Lessons, materials and payments for private tutors, with a private page for each student and each parent.",
  applicationName: "TutorApp",
  appleWebApp: { capable: true, title: "TutorApp", statusBarStyle: "default" },
  formatDetection: { telephone: false },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  // The keyboard shrinks the page on Android as well, so a sheet's buttons stay above it.
  interactiveWidget: "resizes-content",
  // One colour for both schemes on purpose: there is no dark theme, and the bar at the top of
  // every signed-in page and family page is the green rail.
  themeColor: "#073424",
  colorScheme: "only light",
};

const toastStyle = {
  "--normal-bg": "var(--color-ink)",
  "--normal-text": "var(--color-rail-ink)",
  "--normal-border": "var(--color-ink)",
  "--border-radius": "10px",
  fontFamily: "var(--font-sans)",
  fontSize: "var(--text-body)",
} as CSSProperties;

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${hanken.variable} ${sofia.variable} antialiased`}>
      <body className="min-h-dvh">
        {children}
        <Toaster
          position="bottom-center"
          style={toastStyle}
          mobileOffset={{ bottom: "calc(env(safe-area-inset-bottom) + 5rem)" }}
          toastOptions={{ duration: 3500 }}
        />
      </body>
    </html>
  );
}
