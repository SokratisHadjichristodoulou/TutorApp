import type { Metadata } from "next";
import ParentPageView from "./view";

// Served for every /p/<link> address (public/_redirects). The page reads the secret from the
// address in the browser and asks the Worker for that one family's data.
export const metadata: Metadata = {
  title: "Payments and lessons",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

export default function Page() {
  return <ParentPageView />;
}
