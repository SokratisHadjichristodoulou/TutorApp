import type { Metadata } from "next";
import RequestsView from "./view";

export const metadata: Metadata = { title: "Requests" };

export default function Page() {
  return <RequestsView />;
}
