import { NextResponse, type NextRequest } from "next/server";

const MUTATING_METHODS = new Set(["POST", "PUT", "PATCH", "DELETE"]);

function getAllowedOrigins(req: NextRequest): Set<string> {
  const allowed = new Set<string>([req.nextUrl.origin]);
  const host = req.headers.get("host");
  if (host) {
    allowed.add(`https://${host}`);
    allowed.add(`http://${host}`);
  }
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL;
  if (siteUrl) {
    try {
      allowed.add(new URL(siteUrl).origin);
    } catch {
      // ignore invalid env URL
    }
  }
  allowed.add("https://virsaghar.shop");
  allowed.add("https://www.virsaghar.shop");
  return allowed;
}

export function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;
  const origin = req.headers.get("origin");
  const allowedOrigins = getAllowedOrigins(req);

  // Strict CORS / CSRF Origin enforcement for API routes
  if (pathname.startsWith("/api/")) {
    if (req.method === "OPTIONS") {
      if (!origin || !allowedOrigins.has(origin)) {
        return new NextResponse(null, { status: 403 });
      }
      return new NextResponse(null, {
        status: 204,
        headers: {
          "Access-Control-Allow-Origin": origin,
          "Access-Control-Allow-Methods": "GET, POST, PUT, PATCH, DELETE, OPTIONS",
          "Access-Control-Allow-Headers": "Content-Type",
          "Access-Control-Allow-Credentials": "true",
          Vary: "Origin",
        },
      });
    }

    if (MUTATING_METHODS.has(req.method)) {
      const secFetchSite = req.headers.get("sec-fetch-site");
      if (origin && !allowedOrigins.has(origin)) {
        return NextResponse.json(
          { error: "Cross-origin request blocked." },
          { status: 403 }
        );
      }
      if (secFetchSite === "cross-site") {
        return NextResponse.json(
          { error: "Cross-site request blocked." },
          { status: 403 }
        );
      }
    }

    // Fast edge session presence gate for privileged API namespaces
    if (pathname.startsWith("/api/admin/") || pathname.startsWith("/api/portal/")) {
      const token = req.cookies.get("virsa_session")?.value;
      if (!token || !token.includes(".")) {
        return NextResponse.json(
          { error: "Authentication required" },
          { status: 401, headers: { "Cache-Control": "no-store" } }
        );
      }
    }
  }

  const res = NextResponse.next();

  // Hide admin, portal, account, and API routes from search indexing and shared caches
  const isPrivateRoute =
    pathname.startsWith("/admin") ||
    pathname.startsWith("/portal") ||
    pathname.startsWith("/account") ||
    pathname.startsWith("/api/");

  if (isPrivateRoute) {
    res.headers.set("X-Robots-Tag", "noindex, nofollow, noarchive, nosnippet");
    res.headers.set("Cache-Control", "private, no-store, no-cache, must-revalidate");
  }

  if (origin && allowedOrigins.has(origin) && pathname.startsWith("/api/")) {
    res.headers.set("Access-Control-Allow-Origin", origin);
    res.headers.set("Access-Control-Allow-Credentials", "true");
    res.headers.set("Vary", "Origin");
  }

  return res;
}

export const config = {
  matcher: [
    "/admin/:path*",
    "/portal/:path*",
    "/account/:path*",
    "/api/:path*",
  ],
};
