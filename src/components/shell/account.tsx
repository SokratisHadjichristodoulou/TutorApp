"use client";

import { useEffect, useState } from "react";
import { AccountMenu } from "@/components/shell/nav";
import { onRefresh } from "@/lib/live";
import { requireTutor } from "@/lib/session";

/** The signed-in tutor's name in the corner. Read in the browser; a placeholder shows until then. */
export function Account({ compact }: { compact?: boolean }) {
  const [tutor, setTutor] = useState<{ name: string; email: string } | null>(null);
  useEffect(() => {
    let live = true;
    const read = () =>
      requireTutor().then(
        (t) => live && setTutor({ name: t.name, email: t.email }),
        () => undefined,
      );
    read();
    const stop = onRefresh(read);
    return () => {
      live = false;
      stop();
    };
  }, []);

  if (tutor) return <AccountMenu name={tutor.name} email={tutor.email} compact={compact} />;
  return (
    <div className={compact ? "flex size-11 items-center justify-center" : "flex items-center gap-3 p-2"}>
      <span className="size-9 rounded-full bg-rail-active" />
    </div>
  );
}
