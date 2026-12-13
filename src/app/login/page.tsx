/***************************************************************
 *
 *                src/app/login/page.tsx
 *
 *         Author: Grant, Tanish
 *           Date: 10/18/2026
 *      Edited by: Micah
 *           Date: 11/10/2026
 *      Edited by: Vienna and Micah
 *           Date: 12/12/2026
 *
 *        Summary: Admin login page. Updated to have a fake admin sign-in if
 *                 using fake data on 12/12.
 *
 **************************************************************/

import { Suspense } from "react";
import Image from "next/image";
import { redirect } from "next/navigation";
import { FormCard } from "@/components/form-card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { fakeAdminAllowed, getSession } from "@/lib/auth";
import { safeNext } from "@/lib/safe-next";

type SearchParams = Promise<{ next?: string | string[] }>;

async function LoginContent({ searchParams }: { searchParams: SearchParams }) {
    const { next } = await searchParams;
    const target = safeNext(Array.isArray(next) ? next[0] : next);

    if (await getSession()) redirect(target);

    return (
        <FormCard>
            <div className="flex flex-col gap-7.5">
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

                <div className="flex flex-col items-center gap-1.25">
                    <Button type="button" size="lg" disabled>
                        Sign in with ArcGIS
                    </Button>
                    <p className="text-muted-foreground">
                        ArcGIS sign-in is coming soon.
                    </p>
                </div>

                {fakeAdminAllowed() && (
                    <form
                        action="/api/auth/fake-admin"
                        method="post"
                        className="flex flex-col items-center"
                    >
                        <Input type="hidden" name="next" value={target} />
                        <Button type="submit" size="lg" variant="outline">
                            Sign in as fake admin
                        </Button>
                    </form>
                )}
            </div>
        </FormCard>
    );
}

export default function LoginPage({
    searchParams,
}: {
    searchParams: SearchParams;
}) {
    return (
        <Suspense>
            <LoginContent searchParams={searchParams} />
        </Suspense>
    );
}
