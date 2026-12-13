/***************************************************************
 *
 *                src/app/api/auth/sign-out.ts
 *
 *         Author: Vienna and Micah
 *           Date: 12/12/2026
 *
 *        Summary: Redirects when signed out.
 *
 **************************************************************/

import { NextResponse } from "next/server";
import { signOut } from "@/lib/auth";

export async function POST(request: Request) {
    await signOut();
    return NextResponse.redirect(new URL("/login", request.url), 303);
}
