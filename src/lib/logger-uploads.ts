/***************************************************************
 *
 *                src/lib/logger-uploads.ts
 *
 *         Author: Tycho, Tanish
 *           Date: 12/4/2026
 *
 *        Summary: Saves pending logger upload records
 *
 **************************************************************/

import { randomUUID } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

type LoggerUploadInput = {
    siteId: string;
    rawKey: string;
    serial: string;
    rowCount: number;
    firstAt: Date;
    lastAt: Date;
    staffGageFt: number;
    staffAt: Date;
    warnings: string[];
};

export function rawKeyFor(siteId: string, date: Date): string {
    const site = siteId
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-+|-+$/g, "");

    return `logger-files/${site}/${date.toISOString().slice(0, 10)}-${randomUUID().slice(0, 8)}.csv`;
}

export async function createLoggerUpload(input: LoggerUploadInput) {
    const directory = path.join(process.cwd(), ".local-data");
    const file = path.join(directory, "logger-uploads.json");

    await mkdir(directory, { recursive: true });

    let records: unknown[] = [];

    try {
        records = JSON.parse(await readFile(file, "utf8"));
    } catch (error) {
        if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
    }

    const record = {
        ...input,
        id: randomUUID(),
        status: "pending",
        createdAt: new Date(),
    };

    await writeFile(file, JSON.stringify([...records, record], null, 4));
    return record;
}
