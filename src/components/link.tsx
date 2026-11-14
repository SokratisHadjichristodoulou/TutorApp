import NextLink from "next/link";
import type { ComponentProps } from "react";

/**
 * The app's link. Pages are static files, so the router's prefetching costs the Worker nothing
 * and stays on: moving between pages is instant.
 */
export default function Link(props: ComponentProps<typeof NextLink>) {
  return <NextLink {...props} />;
}
