/***************************************************************
 *
 *                src/app/unauthorized.tsx
 *
 *         Author: Zander
 *           Date: 12/01/2026
 *
 *        Summary: Shown when requireAdmin() turns a visit away
 *
 **************************************************************/

import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function Unauthorized() {
    return (
        <main className="mx-auto flex w-full max-w-5xl flex-col items-start gap-4 px-4 py-8">
            <h1 className="font-heading text-title">Admins only</h1>
            <p className="text-muted-foreground">
                Sign in as an admin to see this page.
            </p>
            <Button asChild>
                <Link href="/login">Sign in</Link>
            </Button>
        </main>
    );
}
