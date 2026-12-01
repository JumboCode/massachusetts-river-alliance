/***************************************************************
 *
 *                src/app/login/page.tsx
 *
 *         Author: Grant, Tanish
 *           Date: 10/18/2026
 *      Edited by: Micah
 *           Date: 11/10/2026
 *      Edited by: Zander
 *           Date: 12/01/2026
 *
 *        Summary: Admin sign-in page
 *
 **************************************************************/

import Image from "next/image";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { FormCard } from "@/components/form-card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { fakeAdminAllowed, getSession, safeNext } from "@/lib/auth";

export default function LoginPage({ searchParams }: PageProps<"/login">) {
    return (
        <FormCard>
            <div className="flex flex-col items-center gap-2.5">
                <Image
                    src="/logo-waves.png"
                    alt="Massachusetts Rivers Alliance logo"
                    width={235}
                    height={110}
                    loading="eager"
                    sizes="(max-width: 235px) 100vw, 235px"
                    className="h-auto w-full max-w-58.75"
                />
                <h1 className="text-center font-heading text-display">
                    Admin sign in
                </h1>
            </div>
            <Suspense>
                <SignInOptions searchParams={searchParams} />
            </Suspense>
        </FormCard>
    );
}

// Reads the cookie and the URL, so it renders per request.
async function SignInOptions({
    searchParams,
}: Pick<PageProps<"/login">, "searchParams">) {
    const next = safeNext((await searchParams).next);
    if (await getSession()) redirect(next);

    return (
        <div className="flex flex-col items-center gap-4">
            <div className="flex flex-col items-center gap-1.25">
                <Button disabled size="lg">
                    Sign in with ArcGIS
                </Button>
                <p className="text-meta text-muted-foreground">
                    ArcGIS sign-in is coming soon.
                </p>
            </div>
            {fakeAdminAllowed() && (
                <form action="/api/auth/fake-admin" method="post">
                    <Input type="hidden" name="next" value={next} />
                    <Button type="submit" variant="outline" size="lg">
                        Sign in as fake admin
                    </Button>
                </form>
            )}
        </div>
    );
}
