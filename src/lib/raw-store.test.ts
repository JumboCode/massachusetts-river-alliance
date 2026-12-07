/***************************************************************
 *
 *                src/lib/raw-store.test.ts
 *
 *         Author: Tycho, Tanish
 *           Date: 12/4/2026
 *
 *        Summary: Checks raw file storage and key validation
 *
 **************************************************************/

import { mkdtemp, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { expect, it, vi } from "vitest";
import { deleteRaw, getRaw, putRaw } from "./raw-store";

it("saves, reads, refuses overwrites, deletes and rejects unsafe keys", async () => {
    const directory = await mkdtemp(path.join(os.tmpdir(), "raw-store-"));
    const cwd = vi.spyOn(process, "cwd").mockReturnValue(directory);
    const key = "logger-files/charles/2026-05-29-1a2b3c4d.csv";
    const bytes = Buffer.from("original\r\n");

    try {
        await putRaw(key, bytes);
        expect(await getRaw(key)).toEqual(bytes);

        await expect(putRaw(key, Buffer.from("replacement"))).rejects.toThrow();

        expect(await getRaw(key)).toEqual(bytes);

        await deleteRaw(key);
        expect(await getRaw(key)).toBeNull();

        await expect(putRaw("../secret.csv", bytes)).rejects.toThrow();
        await expect(getRaw("../secret.csv")).rejects.toThrow();
        await expect(deleteRaw("../secret.csv")).rejects.toThrow();
    } finally {
        cwd.mockRestore();
        await rm(directory, { recursive: true, force: true });
    }
});
