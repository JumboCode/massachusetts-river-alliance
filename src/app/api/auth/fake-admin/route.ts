/***************************************************************
 *
 *                src/app/api/auth/fake-admin/route.ts
 *
 *         Author: Vienna and Micah
 *           Date: 12/12/2026
 *
 *        Summary: Contains the API request for signing in as a fake admin.
 *
 **************************************************************/

import { NextResponse } from "next/server";
import { fakeAdminAllowed, signInAsFakeAdmin } from "@/lib/auth";
import { safeNext } from "@/lib/safe-next";

export async function POST(request: Request) {
    if (!fakeAdminAllowed()) {
        return NextResponse.json(
            { error: "Fake admin sign-in is off." },
            { status: 403 },
        );
    }

    const form = await request.formData();
    const target = new URL(safeNext(form.get("next")), request.url);
    if (target.origin !== new URL(request.url).origin) {
        return NextResponse.json({ error: "Bad redirect." }, { status: 400 });
    }

    await signInAsFakeAdmin();
    return NextResponse.redirect(target, 303);
}
