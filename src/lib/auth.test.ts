/***************************************************************
 *
 *                src/lib/auth.test.ts
 *
 *         Author: Zander
 *           Date: 12/01/2026
 *
 *        Summary: Tests for the fake admin rule, the session check and
 *                 the after-sign-in path
 *
 **************************************************************/

import { sealData } from "iron-session";
import { afterEach, describe, expect, it, vi } from "vitest";
import { env } from "@/lib/env";
import {
    fakeAdminAllowed,
    getSession,
    requireAdmin,
    safeNext,
    sessionOptions,
    signInAsFakeAdmin,
} from "./auth";

vi.mock("server-only", () => ({}));
vi.mock("next/server", () => ({ connection: async () => {} }));
vi.mock("next/navigation", () => ({
    unauthorized: () => {
        throw new Error("unauthorized");
    },
}));

// Stands in for the browser's cookies.
let cookie: string | undefined;
vi.mock("next/headers", () => ({
    cookies: async () => ({
        get: (name: string) =>
            name === "mra_session" && cookie
                ? { name, value: cookie }
                : undefined,
        set: (_name: string, value: string) => {
            cookie = value || undefined;
        },
    }),
}));

const testEnv = env as Record<string, unknown>;

afterEach(() => {
    testEnv.ARCGIS_DATA = "fake";
    testEnv.NODE_ENV = "test";
    cookie = undefined;
});

const fakeAdmin = {
    username: "fake-admin",
    displayName: "Fake admin",
    isAdmin: true,
    provider: "fake",
};

describe("fake admin", () => {
    it("is allowed with fake and dev data", () => {
        expect(fakeAdminAllowed()).toBe(true);
        testEnv.ARCGIS_DATA = "dev";
        expect(fakeAdminAllowed()).toBe(true);
    });

    it("is refused with prod data", async () => {
        testEnv.ARCGIS_DATA = "prod";
        expect(fakeAdminAllowed()).toBe(false);
        await expect(signInAsFakeAdmin()).rejects.toThrow();
    });

    it("is refused in production, even with fake data", () => {
        testEnv.NODE_ENV = "production";
        expect(fakeAdminAllowed()).toBe(false);
    });
});

describe("getSession", () => {
    it("is null when signed out", async () => {
        expect(await getSession()).toBeNull();
        await expect(requireAdmin()).rejects.toThrow("unauthorized");
    });

    it("returns the fake admin after sign-in", async () => {
        await signInAsFakeAdmin();
        expect(await requireAdmin()).toEqual({
            username: "fake-admin",
            displayName: "Fake admin",
            isAdmin: true,
        });
    });

    it("drops a fake admin cookie once the data is prod", async () => {
        cookie = await sealData({ user: fakeAdmin }, sessionOptions());
        testEnv.ARCGIS_DATA = "prod";
        expect(await getSession()).toBeNull();
        await expect(requireAdmin()).rejects.toThrow("unauthorized");
    });

    it("drops a cookie sealed with another secret", async () => {
        cookie = await sealData(
            { user: fakeAdmin },
            { password: "x".repeat(32) },
        );
        expect(await getSession()).toBeNull();
    });
});

describe("sessionOptions", () => {
    it("refuses the dev-only secret in production", () => {
        testEnv.NODE_ENV = "production";
        expect(() => sessionOptions()).toThrow("SESSION_SECRET");
    });
});

describe("safeNext", () => {
    it("keeps paths on this site", () => {
        expect(safeNext("/admin")).toBe("/admin");
        expect(safeNext("/admin/upload?site=charles")).toBe(
            "/admin/upload?site=charles",
        );
    });

    it("sends anything else to /admin", () => {
        for (const value of [
            undefined,
            "",
            "admin",
            "https://evil.example",
            "//evil.example",
            "/\\evil.example",
            "/\tevil.example",
            "javascript:alert(1)",
            ["/admin"],
        ]) {
            expect(safeNext(value)).toBe("/admin");
        }
    });
});
