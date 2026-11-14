import type { MetadataRoute } from "next";

export const dynamic = "force-static";

/** Nothing here is public content: tutors sign in, and students and parents hold private links. */
export default function robots(): MetadataRoute.Robots {
  return { rules: { userAgent: "*", disallow: "/" } };
}
