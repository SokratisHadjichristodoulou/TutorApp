import type { Metadata } from "next";
import StudentPageView from "./view";

// Served for every /s/<link> address (public/_redirects). The page reads the secret from the
// address in the browser and asks the Worker for that one family's data.
export const metadata: Metadata = {
  title: "Your materials",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

export default function Page() {
  return <StudentPageView />;
}
