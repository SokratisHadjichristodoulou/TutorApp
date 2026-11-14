"use client";

import { useEffect } from "react";
import { redirect } from "@/lib/live";

/**
 * The app has no public home page: signed-in tutors land on Today, everyone else on sign-in.
 * public/_redirects sends "/" to /today before this page is ever served; this is the fallback
 * for hosts that do not read that file (`npm run dev`).
 */
export default function Home() {
  useEffect(() => {
    void redirect("/today");
  }, []);
  return null;
}
