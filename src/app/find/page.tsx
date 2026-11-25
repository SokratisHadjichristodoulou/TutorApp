import type { Metadata } from "next";
import FindView from "./view";

export const metadata: Metadata = {
  title: "Find a tutor",
  description: "Search private tutors by subject, level or course, and write to the one that fits.",
  // Public, but not for search engines yet (see src/app/robots.ts).
  robots: { index: false, follow: false },
};

export default function Page() {
  return <FindView />;
}
