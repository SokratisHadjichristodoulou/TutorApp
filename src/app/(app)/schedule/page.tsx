import type { Metadata } from "next";
import ScheduleView from "./view";

export const metadata: Metadata = { title: "Schedule" };

export default function Page() {
  return <ScheduleView />;
}
