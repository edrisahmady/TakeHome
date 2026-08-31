import { NextRequest, NextResponse } from "next/server";
import { authkit, handleAuthkitHeaders } from "@workos-inc/authkit-nextjs";

export default async function middleware(request: NextRequest) {
  // Skip auth processing for the session-expired endpoint to avoid redirect loops
  if (request.nextUrl.pathname === "/api/session-expired") {
    return NextResponse.next();
  }

  const { session, headers } = await authkit(request);

  // Enforce absolute session timeout for the configured organization.
  // Other orgs and users without an org are completely unaffected.
  const acmeOrgId = process.env.ACME_ORG_ID;
  const maxMinutes = Number(process.env.ACME_SESSION_MAX_MINUTES);

  if (
    acmeOrgId &&
    maxMinutes > 0 &&
    session.user &&
    session.organizationId === acmeOrgId
  ) {
    const startedAt = request.cookies.get("session_started_at")?.value;
    if (startedAt) {
      const elapsedMs = Date.now() - Number(startedAt);
      if (elapsedMs > maxMinutes * 60 * 1000) {
        // Session exceeded the absolute timeout — force sign-out
        return NextResponse.redirect(
          new URL("/api/session-expired", request.url),
        );
      }
    }
  }

  return handleAuthkitHeaders(request, headers);
}

export const config = {
  matcher: ["/", "/account/:path*", "/team/:path*", "/api/:path*"],
};
