/***************************************************************
 *
 *                src/proxy.ts
 *
 *         Author: Zander
 *           Date: 12/01/2026
 *
 *        Summary: Sends signed-out visits to admin pages to sign-in
 *
 **************************************************************/

import { unsealData } from "iron-session";
import { type NextRequest, NextResponse } from "next/server";
import { isValidSession, sessionOptions } from "@/lib/auth";

// Runs before every admin page. It only saves a step: requireAdmin() on
// each page and API route is what actually keeps non-admins out.
export async function proxy(request: NextRequest) {
    const options = sessionOptions();
    const sealed = request.cookies.get(options.cookieName)?.value;
    // A missing, expired or tampered cookie unseals to {}.
    const { user } = sealed
        ? await unsealData<{ user?: { provider?: string } }>(sealed, options)
        : {};
    if (user && isValidSession(user)) return NextResponse.next();

    const { pathname, search } = request.nextUrl;
    const url = new URL("/login", request.url);
    url.searchParams.set("next", pathname + search);
    return NextResponse.redirect(url);
}

export const config = {
    matcher: ["/admin/:path*"],
};
