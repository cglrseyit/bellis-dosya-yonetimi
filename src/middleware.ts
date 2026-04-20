import { NextRequest, NextResponse } from "next/server";
import { getIronSession } from "iron-session";
import { sessionOptions } from "@/lib/session";
import { SessionUser } from "@/types";
import { Role } from "@prisma/client";

const PUBLIC_PATHS = ["/login", "/api/auth/login", "/api/health"];
const ADMIN_PATHS = ["/admin", "/api/admin", "/api/users", "/api/departments"];
const SUPERADMIN_PATHS = ["/admin/backups", "/api/backup"];

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Allow public paths
  if (PUBLIC_PATHS.some((p) => pathname.startsWith(p))) {
    return NextResponse.next();
  }

  // Allow static assets
  if (
    pathname.startsWith("/_next") ||
    pathname.startsWith("/favicon") ||
    pathname.startsWith("/public")
  ) {
    return NextResponse.next();
  }

  // Get session
  const response = NextResponse.next();
  const session = await getIronSession<{ user?: SessionUser }>(
    request,
    response,
    sessionOptions
  );

  if (!session.user) {
    if (pathname.startsWith("/api/")) {
      return NextResponse.json(
        { success: false, error: "Unauthorized" },
        { status: 401 }
      );
    }
    return NextResponse.redirect(new URL("/login", request.url));
  }

  const user = session.user;

  // Check superadmin-only paths
  if (SUPERADMIN_PATHS.some((p) => pathname.startsWith(p))) {
    if (user.role !== Role.SUPERADMIN) {
      if (pathname.startsWith("/api/")) {
        return NextResponse.json(
          { success: false, error: "Forbidden" },
          { status: 403 }
        );
      }
      return NextResponse.redirect(new URL("/", request.url));
    }
  }

  // Check admin paths
  if (ADMIN_PATHS.some((p) => pathname.startsWith(p))) {
    if (user.role === Role.USER) {
      if (pathname.startsWith("/api/")) {
        return NextResponse.json(
          { success: false, error: "Forbidden" },
          { status: 403 }
        );
      }
      return NextResponse.redirect(new URL("/", request.url));
    }
  }

  // Add CSRF header check for mutating requests
  if (["POST", "PUT", "DELETE", "PATCH"].includes(request.method)) {
    const origin = request.headers.get("origin");
    const host = request.headers.get("host");

    if (origin && host) {
      try {
        const originHost = new URL(origin).host;
        if (originHost !== host && !pathname.startsWith("/api/auth/login")) {
          return NextResponse.json(
            { success: false, error: "CSRF check failed" },
            { status: 403 }
          );
        }
      } catch {
        // ignore malformed origin
      }
    }
  }

  return response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
