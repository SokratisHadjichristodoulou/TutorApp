"use client";

import { useEffect } from "react";
import { refresh } from "@/lib/live";

/** Re-reads the page once a minute while it is visible, so "in 5 min" and Join stay true. */
export function AutoRefresh({ seconds = 60 }: { seconds?: number }) {
  useEffect(() => {
    const tick = () => {
      if (document.visibilityState === "visible") refresh();
    };
    const id = window.setInterval(tick, seconds * 1000);
    document.addEventListener("visibilitychange", tick);
    return () => {
      window.clearInterval(id);
      document.removeEventListener("visibilitychange", tick);
    };
  }, [seconds]);
  return null;
}
