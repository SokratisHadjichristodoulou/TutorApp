import type { Metadata } from "next";
import WelcomeView from "./view";

export const metadata: Metadata = { title: "Set up" };

export default function Page() {
  return <WelcomeView />;
}
