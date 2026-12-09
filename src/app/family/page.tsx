import type { Metadata } from "next";
import FamilyInviteView from "./view";

// Served for every /family/<link> address (public/_redirects): a student's invite to a parent.
// The page reads the link from the address in the browser and asks the Worker who sent it.
export const metadata: Metadata = {
  title: "An invite from your child",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

export default function Page() {
  return <FamilyInviteView />;
}
