import { redirect } from "next/navigation";

/** The app has no public home page: signed-in tutors land on Today, everyone else on sign-in. */
export default function Home() {
  redirect("/today");
}
