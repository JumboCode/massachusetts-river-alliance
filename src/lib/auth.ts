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
import { getIronSession } from "iron-session";
import { cookies } from "next/headers";
import { unauthorized } from "next/navigation";
import { connection } from "next/server";
import { env } from "@/lib/env";

export type Session = {
    username: string;
    displayName: string;
    isAdmin: boolean;
};

// What the cookie holds. provider says how the admin signed in, so each
// kind can be re-checked on every read.
type StoredSession = Session & { provider: "fake" };

// Not a secret: lets the app run on a dev machine without SESSION_SECRET.
const DEV_ONLY_SECRET = "dev-only-session-secret-never-use-in-production";

export function sessionOptions() {
    const password =
        env.SESSION_SECRET ??
        (env.NODE_ENV === "production" ? undefined : DEV_ONLY_SECRET);
    if (!password) {
        throw new Error("SESSION_SECRET is required in production.");
    }
    return {
        password,
        cookieName: "mra_session",
        ttl: 8 * 60 * 60, // 8 hours
        cookieOptions: {
            httpOnly: true,
            sameSite: "lax" as const,
            secure: env.NODE_ENV === "production",
            path: "/",
        },
    };
}

// The fake admin can only touch sample or test data, and never on a
// deployed site.
export function fakeAdminAllowed(): boolean {
    return env.ARCGIS_DATA !== "prod" && env.NODE_ENV !== "production";
}

// Checked on every read, so a fake admin cookie stops working as soon as
// the app points at MRA's real data.
export function isValidSession(stored: { provider?: string }): boolean {
    return stored.provider === "fake" && fakeAdminAllowed();
}

// connection() keeps session reads at request time: they depend on the
// cookie, and unsealing checks the current time.
async function cookieSession() {
    await connection();
    return getIronSession<{ user: StoredSession }>(
        await cookies(),
        sessionOptions(),
    );
}

export async function getSession(): Promise<Session | null> {
    const { user } = await cookieSession();
    if (!user || !isValidSession(user)) return null;
    return {
        username: user.username,
        displayName: user.displayName,
        isAdmin: user.isAdmin,
    };
}

// The first line of every admin page and admin API route. Not an admin:
// pages show src/app/unauthorized.tsx, API routes answer 401.
export async function requireAdmin(): Promise<Session> {
    const session = await getSession();
    if (!session?.isAdmin) unauthorized();
    return session;
}

export async function signInAsFakeAdmin() {
    if (!fakeAdminAllowed()) {
        throw new Error("Fake admin sign-in is off with this data.");
    }
    const session = await cookieSession();
    session.user = {
        username: "fake-admin",
        displayName: "Fake admin",
        isAdmin: true,
        provider: "fake",
    };
    await session.save();
}

export async function signOut() {
    (await cookieSession()).destroy();
}

// Where to go after sign-in. Only paths on this site, so a link like
// /login?next=https://evil.example can't send an admin somewhere else.
export function safeNext(value: unknown): string {
    const fallback = "/admin";
    if (typeof value !== "string" || !value.startsWith("/")) return fallback;
    // "//evil.example" and "/\evil.example" are other sites to a browser.
    if (/[\\\s]/.test(value)) return fallback;
    const base = "http://same.site";
    const url = new URL(value, base);
    if (url.origin !== base) return fallback;
    return url.pathname + url.search + url.hash;
}
