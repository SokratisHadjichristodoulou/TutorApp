import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import type { Database } from "@/lib/supabase/types";

/**
 * Everything needs a signed-in tutor except:
 *   /auth/*  the sign-in screens
 *   /p/*     parent pages, which carry their own secret in the address
 *   /s/*     student pages, likewise
 *   /cal/*   calendar feeds, likewise
 * Pages check again on the server (requireTutor), so the app stays safe even
 * if this matcher changes.
 */
const secretLinks = ["/p", "/s", "/cal"];
const signedOutOnly = ["/auth/sign-in", "/auth/sign-up", "/auth/forgot-password"];

const under = (pathname: string, prefix: string) =>
  pathname === prefix || pathname.startsWith(`${prefix}/`);

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // No session involved: skip the round trip to the sign-in service.
  if (secretLinks.some((prefix) => under(pathname, prefix))) return NextResponse.next();

  const isAuthScreen = under(pathname, "/auth");
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) {
    // Not configured: the sign-in screens still render, everything else stays closed.
    return isAuthScreen ? NextResponse.next() : NextResponse.redirect(new URL("/auth/sign-in", request.url));
  }

  // Refresh the session and pass the updated cookies on to the page.
  let response = NextResponse.next({ request });
  const supabase = createServerClient<Database>(url, key, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
      },
    },
  });

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const withCookies = (res: NextResponse) => {
    response.cookies.getAll().forEach((c) => res.cookies.set(c));
    return res;
  };

  if (isAuthScreen) {
    // A tutor who is already signed in has no use for the sign-in form.
    return user && signedOutOnly.includes(pathname)
      ? withCookies(NextResponse.redirect(new URL("/today", request.url)))
      : response;
  }

  if (!user) return withCookies(NextResponse.redirect(new URL("/auth/sign-in", request.url)));
  return response;
}

export const config = {
  // Everything except static files and images.
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|robots.txt|manifest.webmanifest|.*\\.(?:png|jpg|jpeg|svg|webp|ico)$).*)",
  ],
};
