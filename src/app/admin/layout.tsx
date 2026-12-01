/***************************************************************
 *
 *                src/app/admin/layout.tsx
 *
 *         Author: Zander
 *           Date: 12/01/2026
 *
 *        Summary: Wraps the admin pages; holds the sign-out button until
 *                 the navbar does
 *
 **************************************************************/

import { Button } from "@/components/ui/button";

export default function AdminLayout({ children }: LayoutProps<"/admin">) {
    return (
        <>
            <header className="flex justify-end bg-muted px-4 py-2">
                <form action="/api/auth/sign-out" method="post">
                    <Button type="submit" variant="ghost">
                        Sign out
                    </Button>
                </form>
            </header>
            {children}
        </>
    );
}
