/***************************************************************
 *
 *                src/app/api/auth/fake-admin/route.ts
 *
 *         Author: Zander
 *           Date: 12/01/2026
 *
 *        Summary: "Sign in as fake admin", only with fake or dev data on
 *                 a dev machine
 *
 **************************************************************/

import { fakeAdminAllowed, safeNext, signInAsFakeAdmin } from "@/lib/auth";

export async function POST(request: Request) {
    // The login page hides the button too, but this is the real check.
    if (!fakeAdminAllowed()) {
        return Response.json(
            { error: "Fake admin sign-in is off." },
            { status: 403 },
        );
    }
    await signInAsFakeAdmin();
    const form = await request.formData().catch(() => null);
    const next = safeNext(form?.get("next"));
    // 303 so the browser follows with a GET.
    return Response.redirect(new URL(next, request.url), 303);
}
