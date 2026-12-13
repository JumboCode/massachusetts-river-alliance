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
