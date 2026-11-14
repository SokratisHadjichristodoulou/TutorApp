import type { Metadata } from "next";
import StudentsView from "./view";

export const metadata: Metadata = { title: "Students" };

export default function Page() {
  return <StudentsView />;
}
