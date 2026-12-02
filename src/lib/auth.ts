/***************************************************************
 *
 *                src/lib/auth.ts
 *
 *         Author: Zander
 *           Date: 12/01/2026
 *
 *        Summary: Who is signed in, and the admin check for admin
 *                 pages and API routes
 *
 **************************************************************/

import "server-only";
import { env } from "@/lib/env";

export type Session = {
    username: string;
    displayName: string;
    isAdmin: boolean;
};

export async function getSession(): Promise<Session | null> {
    if (env.ARCGIS_DATA === "prod" || env.NODE_ENV === "production") {
        return null;
    }
    return { username: "dev-admin", displayName: "Dev admin", isAdmin: true };
}

// The first line of every admin page and admin API route.
export async function requireAdmin(): Promise<Session> {
    const session = await getSession();
    if (!session?.isAdmin) throw new Error("Admin sign-in required");
    return session;
}
