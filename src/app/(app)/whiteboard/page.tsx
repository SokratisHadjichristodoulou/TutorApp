import type { Metadata } from "next";
import { Whiteboard } from "@/components/whiteboard/board";

export const metadata: Metadata = { title: "Whiteboard" };

/**
 * The board fills everything right of the rail (wide screens) or between the top bar and the tab
 * bar (phones), instead of sitting in the padded page column like the other screens.
 */
export default function Page() {
  return (
    <div className="fixed inset-x-0 top-[calc(3.5rem+env(safe-area-inset-top))] bottom-[calc(4rem+1px+env(safe-area-inset-bottom))] z-20 lg:top-0 lg:bottom-0 lg:left-58">
      <Whiteboard />
    </div>
  );
}
