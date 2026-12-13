/***************************************************************
 *
 *                src/lib/auth.ts
 *
 *         Authors: Micah and Vienna
 *           Date: 12/12/2026
 *
 *        Summary: Gets the current session information and determines whether
 *                 the user is an admin or not. Destroys session information
 *                 upon signout.
 *
 *                 Also implements a fake admin for development purposes.
 *
 **************************************************************/

import "server-only";
import { cookies } from "next/headers";
import { connection } from "next/server";
import { redirect } from "next/navigation";
import { getIronSession, unsealData, type SessionOptions } from "iron-session";
import { env } from "@/lib/env";

export type Session = {
    username: string;
    displayName: string;
    isAdmin: boolean;
};

type Provider = "fake";
type StoredSession = Session & { provider: Provider };

const COOKIE_NAME = "mra_session";
const SESSION_TTL_SECONDS = 8 * 60 * 60;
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

export function fakeAdminAllowed(): boolean {
    return env.ARCGIS_DATA !== "prod" && env.NODE_ENV !== "production";
}

export async function getSession(): Promise<Session | null> {
    await connection();

    const session = await getIron();
    const user = session.user;

    if (!user) return null;

    if (user.provider === "fake" && !fakeAdminAllowed()) return null;

    return {
        username: user.username,
        displayName: user.displayName,
        isAdmin: user.isAdmin,
    };
}

export async function signInAsFakeAdmin(): Promise<void> {
    if (!fakeAdminAllowed()) {
        throw new Error("Fake admin sign-in is not allowed.");
    }

    const session = await getIron();
    session.user = {
        username: "fake-admin",
        displayName: "Fake admin",
        isAdmin: true,
        provider: "fake",
    };
    await session.save();
}

export async function signOut(): Promise<void> {
    const session = await getIron();
    session.destroy();
}

export async function hasValidSession(
    cookieValue: string | undefined,
): Promise<boolean> {
    if (!cookieValue) return false;

    const { password } = getSessionOptions(); // throws if misconfigured

    // Returns {} for a bad cookie, so no try/catch is needed.
    const data = await unsealData<{ user?: StoredSession }>(cookieValue, {
        password,
        ttl: SESSION_TTL_SECONDS,
    });
    if (!data.user) return false;
    if (data.user.provider === "fake" && !fakeAdminAllowed()) return false;
    return true;
}

export async function requireAdmin(): Promise<Session> {
    const session = await getSession();
    if (!session?.isAdmin) redirect("/login");
    return session;
}
