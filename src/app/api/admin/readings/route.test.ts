/***************************************************************
 *
 *                src/app/api/admin/readings/route.test.ts
 *
 *         Author: Grant, Caitlyn
 *           Date: 12/06/2026
 *
 *        Summary: Tests for the admin status and edit routes,
 *                 calling PATCH directly with mocked deps
 *
 **************************************************************/

import { beforeEach, expect, vi, test } from "vitest";
import { PATCH } from "./route";
import { PATCH as PATCH_EDIT } from "./[id]/route";
import { getSession } from "@/lib/auth";
import { setStatus, updateReading } from "@/lib/arcgis";

vi.mock("@/lib/auth");

// Not completely sure why this is necessary; approved tests fail without it
vi.mock("@/lib/arcgis", async (importOriginal) => ({
    ...(await importOriginal<typeof import("@/lib/arcgis")>()),
    setStatus: vi.fn(),
    updateReading: vi.fn(),
}));

vi.mock("server-only", () => ({}));

const ADMIN = {
    username: "dev-admin",
    displayName: "Dev admin",
    isAdmin: true,
};

beforeEach(() => {
    vi.resetAllMocks();
    vi.mocked(getSession).mockResolvedValue(null);
});

test("PATCH /api/admin/readings - non-admin cannot edit anything", async () => {
    const res = await PATCH(
        new Request("http://localhost/api/admin/readings", {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ ids: ["4"], status: "approved" }),
        }),
    );

    expect(res.status).toBe(401);
    expect(setStatus).not.toHaveBeenCalled();
});

test("PATCH /api/admin/readings - reject without a reason is a 400", async () => {
    vi.mocked(getSession).mockResolvedValue(ADMIN);

    const res = await PATCH(
        new Request("http://localhost/api/admin/readings", {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ ids: ["4"], status: "rejected" }),
        }),
    );

    expect(res.status).toBe(400);
    expect(setStatus).not.toHaveBeenCalled();
});

test("PATCH /api/admin/readings - approve passes 'null' as reason", async () => {
    vi.mocked(getSession).mockResolvedValue(ADMIN);

    const res = await PATCH(
        new Request("http://localhost/api/admin/readings", {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ ids: ["4"], status: "approved" }),
        }),
    );

    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ ok: true });
    expect(setStatus).toHaveBeenCalledWith(["4"], "approved", null);
});

test("PATCH /api/admin/readings/[id] - edit with a 'submitted' field is a 400", async () => {
    vi.mocked(getSession).mockResolvedValue(ADMIN);

    const res = await PATCH_EDIT(
        new Request("http://localhost/api/admin/readings/4", {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ submittedGageHeightFt: 1 }),
        }),
        { params: Promise.resolve({ id: "4" }) },
    );

    expect(res.status).toBe(400);
    expect(updateReading).not.toHaveBeenCalled();
});
