/***************************************************************
 *
 *                src/lib/auth.test.ts
 *
 *         Author: Vienna and Micah
 *           Date: 12/12/2026
 *
 *        Summary: Contains tests for admin page redirects
 *
 **************************************************************/

import { beforeEach, describe, expect, it, vi } from "vitest";
import { sealData } from "iron-session";

const { jar, mockEnv } = vi.hoisted(() => ({
    jar: {} as Record<string, string>,
    mockEnv: {
        ARCGIS_DATA: "fake" as "fake" | "dev" | "prod",
        NODE_ENV: "development" as "development" | "production" | "test",
        SESSION_SECRET: undefined as string | undefined,
    },
}));

vi.mock("server-only", () => ({}));
vi.mock("@/lib/env", () => ({ env: mockEnv }));
vi.mock("next/server", () => ({ connection: async () => {} }));
vi.mock("next/navigation", () => ({
    redirect: (url: string) => {
        throw new Error(`REDIRECT:${url}`);
    },
}));
vi.mock("next/headers", () => ({
    cookies: async () => ({
        get: (name: string) =>
            name in jar ? { name, value: jar[name] } : undefined,
        set: (name: string, value: string) => {
            if (value === "") delete jar[name];
            else jar[name] = value;
        },
        delete: (name: string) => {
            delete jar[name];
        },
    }),
}));

import {
    fakeAdminAllowed,
    getSession,
    requireAdmin,
    signInAsFakeAdmin,
    signOut,
} from "@/lib/auth";
import { safeNext } from "@/lib/safe-next";

const FAKE_ADMIN = {
    username: "fake-admin",
    displayName: "Fake admin",
    isAdmin: true,
};

beforeEach(() => {
    for (const key of Object.keys(jar)) delete jar[key];
    mockEnv.ARCGIS_DATA = "fake";
    mockEnv.NODE_ENV = "development";
    mockEnv.SESSION_SECRET = undefined;
});

describe("fake admin rule", () => {
    it.each(["fake", "dev"] as const)(
        "is allowed with ARCGIS_DATA=%s",
        (mode) => {
            mockEnv.ARCGIS_DATA = mode;
            expect(fakeAdminAllowed()).toBe(true);
        },
    );

    it("is refused with ARCGIS_DATA=prod", async () => {
        mockEnv.ARCGIS_DATA = "prod";
        expect(fakeAdminAllowed()).toBe(false);
        await expect(signInAsFakeAdmin()).rejects.toThrow();
    });

    it("is refused when NODE_ENV is production", async () => {
        mockEnv.NODE_ENV = "production";
        expect(fakeAdminAllowed()).toBe(false);
        await expect(signInAsFakeAdmin()).rejects.toThrow();
    });
});

describe("requireAdmin", () => {
    it("redirects to /login when signed out", async () => {
        await expect(requireAdmin()).rejects.toThrow("REDIRECT:/login");
    });

    it("returns the fake admin after sign-in", async () => {
        await signInAsFakeAdmin();
        expect(await requireAdmin()).toEqual(FAKE_ADMIN);
    });

    it("redirects again after sign-out", async () => {
        await signInAsFakeAdmin();
        await signOut();
        await expect(requireAdmin()).rejects.toThrow("REDIRECT:/login");
    });
});

describe("session cookie", () => {
    it("does not expose provider from getSession()", async () => {
        await signInAsFakeAdmin();
        expect(await getSession()).toEqual(FAKE_ADMIN);
    });

    it("stops working on prod data", async () => {
        await signInAsFakeAdmin();
        mockEnv.ARCGIS_DATA = "prod";
        mockEnv.SESSION_SECRET = undefined;
        // prod would normally have a secret; keep the same password so only
        // the fake-admin rule is being tested.
        expect(await getSession()).toBeNull();
    });

    it("ignores a cookie sealed with another secret", async () => {
        jar["mra_session"] = await sealData(
            { user: { ...FAKE_ADMIN, provider: "fake" } },
            {
                password: "a-completely-different-secret-32-chars-long!!",
                ttl: 60 * 60,
            },
        );
        expect(await getSession()).toBeNull();
    });
});

describe("safeNext", () => {
    it.each([
        "https://evil.example",
        "//evil.example",
        "/\\evil.example",
        "javascript:alert(1)",
    ])("turns %s into /admin", (value) => {
        expect(safeNext(value)).toBe("/admin");
    });

    it("turns non-strings into /admin", () => {
        expect(safeNext(null)).toBe("/admin");
        expect(safeNext(undefined)).toBe("/admin");
    });

    it("keeps a path on our site, with query", () => {
        expect(safeNext("/admin/anything?x=1")).toBe("/admin/anything?x=1");
    });
});
