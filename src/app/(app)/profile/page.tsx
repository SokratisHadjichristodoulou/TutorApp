import type { Metadata } from "next";
import ProfileView from "./view";

export const metadata: Metadata = { title: "Public profile" };

export default function Page() {
  return <ProfileView />;
}
