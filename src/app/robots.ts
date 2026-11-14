import type { MetadataRoute } from "next";

/** Nothing here is public content: tutors sign in, and students and parents hold private links. */
export default function robots(): MetadataRoute.Robots {
  return { rules: { userAgent: "*", disallow: "/" } };
}
