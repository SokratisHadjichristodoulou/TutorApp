import NextLink from "next/link";
import type { ComponentProps } from "react";

/**
 * The app's link. Prefetching is off: every prefetch is a full server render, and on Cloudflare's
 * free plan each render counts against a small CPU allowance. Pages are fetched when they are
 * opened instead. Pass `prefetch` to opt back in for one link.
 */
export default function Link(props: ComponentProps<typeof NextLink>) {
  return <NextLink prefetch={false} {...props} />;
}
