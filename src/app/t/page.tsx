import type { Metadata } from "next";
import TutorPageView from "./view";

// Served for every /t/<name> address (public/_redirects). The page reads the name from the
// address in the browser and asks the database for that tutor's public profile.
export const metadata: Metadata = {
  title: "Tutor",
  // Public, but not for search engines yet (see src/app/robots.ts).
  robots: { index: false, follow: false },
};

export default function Page() {
  return <TutorPageView />;
}
