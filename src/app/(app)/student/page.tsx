import type { Metadata } from "next";
import StudentView from "./view";

export const metadata: Metadata = { title: "Student" };

export default function Page() {
  return <StudentView />;
}
