import { getSessionCookie } from "better-auth/cookies";
import { NextResponse, type NextRequest } from "next/server";

/**
 * Hanya untuk kenyamanan: pengunjung tanpa cookie langsung diarahkan ke login.
 * Hak akses yang sebenarnya diperiksa di setiap halaman dan endpoint.
 */
export function proxy(request: NextRequest) {
  if (getSessionCookie(request)) return NextResponse.next();
  const login = new URL("/login", request.url);
  login.searchParams.set("next", request.nextUrl.pathname);
  return NextResponse.redirect(login);
}

export const config = { matcher: ["/dashboard/:path*", "/admin/:path*"] };
