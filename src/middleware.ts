import { NextResponse, type NextRequest } from "next/server";
import { SESSION_COOKIE, verifySessionToken } from "@/lib/session";

export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;
  const isLogin = pathname === "/login";
  const session = await verifySessionToken(req.cookies.get(SESSION_COOKIE)?.value).catch(() => null);

  if (!session && !isLogin && pathname !== "/api/do/login") {
    if (pathname.startsWith("/api/")) {
      return NextResponse.json({ error: "Not signed in" }, { status: 401 });
    }
    const url = req.nextUrl.clone();
    url.pathname = "/login";
    url.search = "";
    return NextResponse.redirect(url);
  }
  if (session && isLogin) {
    const url = req.nextUrl.clone();
    url.pathname = "/";
    url.search = "";
    return NextResponse.redirect(url);
  }
  return NextResponse.next();
}

export const config = {
  // Everything except static files, icons and the web manifest.
  matcher: ["/((?!_next/static|_next/image|icons/|decor/|banks/|favicon.ico|manifest.webmanifest|apple-touch-icon.png).*)"],
};
