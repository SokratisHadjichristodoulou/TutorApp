import type { MetadataRoute } from "next";

export const dynamic = "force-static";

/**
 * Nothing here is for search engines. Tutors sign in, and students and parents hold private
 * links. The tutor directory (/find and /t/<name>) is open to anyone who has the address, but
 * stays out of search engines until the owner decides otherwise.
 */
export default function robots(): MetadataRoute.Robots {
  return { rules: { userAgent: "*", disallow: "/" } };
}
