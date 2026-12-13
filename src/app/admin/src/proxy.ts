/***************************************************************
 *
 *                src/app/admin/src/proxy.ts
 *
 *         Author: Vienna and Micah
 *           Date: 12/12/2026
 *
 *        Summary: Redirects based on information inside the session cookie.
 *
 **************************************************************/
import { NextResponse, type NextRequest } from "next/server";
import { hasValidSession } from "@/lib/auth";

export async function proxy(request: NextRequest) {
    const cookie = request.cookies.get("mra_session")?.value;
    if (await hasValidSession(cookie)) return NextResponse.next();

    const { pathname, search } = request.nextUrl;
    const loginUrl = new URL("/login", request.url);
    loginUrl.searchParams.set("next", pathname + search);
    return NextResponse.redirect(loginUrl);
}

export const config = { matcher: ["/admin/:path*"] };
