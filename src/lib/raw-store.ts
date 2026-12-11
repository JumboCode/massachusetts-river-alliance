/***************************************************************
 *
 *                src/lib/raw-store.ts
 *
 *         Author: Tycho, Tanish
 *           Date: 12/4/2026
 *
 *        Summary: Stores original logger files without overwriting
 *
 **************************************************************/

import { mkdir, readFile, unlink, writeFile } from "node:fs/promises";
import path from "node:path";

function rawPath(key: string): string {
    if (
        !/^logger-files\/[a-z0-9]+(?:-[a-z0-9]+)*\/\d{4}-\d{2}-\d{2}-[a-f0-9]{8}\.csv$/.test(
            key,
        )
    ) {
        throw new Error("Invalid raw file key");
    }

    return path.join(process.cwd(), ".local-data", "raw", key);
}

export async function putRaw(key: string, bytes: Uint8Array): Promise<void> {
    const file = rawPath(key);
    await mkdir(path.dirname(file), { recursive: true });
    await writeFile(file, bytes, { flag: "wx" });
}

export async function getRaw(key: string): Promise<Buffer | null> {
    const file = rawPath(key);

    try {
        return await readFile(file);
    } catch (error) {
        if ((error as NodeJS.ErrnoException).code === "ENOENT") return null;
        throw error;
    }
}

export async function deleteRaw(key: string): Promise<void> {
    await unlink(rawPath(key));
}
