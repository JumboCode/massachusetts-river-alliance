/***************************************************************
 *
 *                src/app/api/auth/sign-out/route.ts
 *
 *         Author: Zander
 *           Date: 12/01/2026
 *
 *        Summary: Ends the admin session
 *
 **************************************************************/

import { signOut } from "@/lib/auth";

export async function POST(request: Request) {
    await signOut();
    return Response.redirect(new URL("/login", request.url), 303);
}
