import { auth } from "@/lib/auth/server";

/**
 * Everything needs a signed-in tutor except the sign-in screens (public by default in the SDK),
 * the family pages (/p/<secret>) and calendar feeds (/cal/<secret>), which carry their own secret.
 */
export default auth.middleware({
  loginUrl: "/auth/sign-in",
  publicRoutes: ["/p", "/cal"],
});

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|icon.svg|apple-icon|apple-touch-icon|icon-|manifest.webmanifest|robots.txt).*)",
  ],
};
