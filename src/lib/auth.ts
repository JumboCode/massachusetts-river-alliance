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
import { cookies } from "next/headers";
import { connection } from "next/server";
import { getIronSession, type SessionOptions } from "iron-session";
import { env } from "@/lib/env";

export type Session = {
    username: string;
    displayName: string;
    isAdmin: boolean;
};

type Provider = "fake";
type StoredSession = Session & { provider: Provider };
const COOKIE_NAME = "mra_session";
const SESSION_TTL_SECONDS = 8 * 60 * 60; // 8 hours

const DEV_PASSWORD = "dev-only-session-password-do-not-use-in-production";

function getSessionOptions(): SessionOptions {
    const isProduction = env.NODE_ENV === "production";

    const password =
        env.SESSION_SECRET ?? (isProduction ? undefined : DEV_PASSWORD);

    if (!password) {
        throw new Error("SESSION_SECRET must be set in production.");
    }

    return {
        password,
        cookieName: COOKIE_NAME,
        ttl: SESSION_TTL_SECONDS,
        cookieOptions: {
            httpOnly: true,
            sameSite: "lax",
            secure: isProduction,
        },
    };
}

async function getIron() {
    return getIronSession<{ user?: StoredSession }>(
        await cookies(),
        getSessionOptions(),
    );
}

export async function getSession(): Promise<Session | null> {
    await connection();

    const session = await getIron();
    const user = session.user;

    if (!user) {
        return null;
    }

    return {
        username: user.username,
        displayName: user.displayName,
        isAdmin: user.isAdmin,
    };
}

export async function createSession(user: Session): Promise<void> {
    const session = await getIron();
    session.user = {
        username: user.username,
        displayName: user.displayName,
        isAdmin: true,
        provider: "fake",
    };
    await session.save();
}

export async function destroySession(): Promise<void> {
    const session = await getIron();
    session.destroy();
}

// The first line of every admin page and admin API route.
export async function requireAdmin(): Promise<Session> {
    const session = await getSession();
    if (!session?.isAdmin) throw new Error("Admin sign-in required");
    return session;
}
