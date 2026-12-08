/***************************************************************
 *
 *                src/lib/arcgis/fake.test.ts
 *
 *         Author: Caitlyn, Tanish, Zander
 *           Date: 11/10/2026
 *
 *        Summary: Tests for the sample sites and readings
 *
 **************************************************************/

import { expect, test } from "vitest";
import {
    createReading,
    getReading,
    getReadings,
    getSites,
    setStatus,
    updateReading,
} from "./fake";
import { toPublicReading } from "./schemas";

test("the first reading from getReadings() is newer than the second", async () => {
    const readings = await getReadings();
    expect(readings[0].observedAt.getTime()).toBeGreaterThan(
        readings[1].observedAt.getTime(),
    );
});

test("toPublicReading() only keeps public fields", async () => {
    const [reading] = await getReadings({ status: "approved" });
    expect(Object.keys(toPublicReading(reading)).sort()).toEqual([
        "conditions",
        "gageHeightFt",
        "id",
        "observedAt",
        "siteId",
        "weather",
    ]);
});

test("getReadings() filters by status and site, newest first", async () => {
    const readings = await getReadings({
        status: "approved",
        siteId: "nashua",
    });

    expect(readings.length).toBeGreaterThan(0);
    for (let i = 1; i < readings.length; i++) {
        expect(readings[i - 1].observedAt.getTime()).toBeGreaterThanOrEqual(
            readings[i].observedAt.getTime(),
        );
    }
    for (const reading of readings) {
        expect(reading.status).toBe("approved");
        expect(reading.siteId).toBe("nashua");
    }
});

test("getSites() returns sites with coordinates", async () => {
    const sites = await getSites();
    expect(sites.length).toBeGreaterThan(0);
    for (const site of sites) {
        expect(Number.isFinite(site.latitude)).toBe(true);
        expect(Number.isFinite(site.longitude)).toBe(true);
    }
});

const testInput = {
    siteId: "charles",
    gageHeightFt: 3.5,
    observedAt: new Date("2026-11-09T14:30:00Z"),
    waterDepth: null,
    monitorName: "Test Monitor",
    weather: null,
    conditions: null,
    notes: null,
};

test("createReading() saves a pending reading and keeps the originals", async () => {
    const first = await createReading(testInput, []);
    const second = await createReading(testInput, []);

    expect(first.status).toBe("pending");
    expect(first.id).not.toBe(second.id);
    expect(first.submittedGageHeightFt).toBe(3.5);
    expect(await getReading(first.id)).toEqual(first);
});

test("a new reading isn't approved", async () => {
    const created = await createReading(testInput, []);
    const approved = await getReadings({ status: "approved" });
    expect(approved.map((r) => r.id)).not.toContain(created.id);
});

test("setStatus() records the reject reason and review time", async () => {
    const { id } = await createReading(testInput, []);

    await setStatus([id], "rejected", "Gage was underwater");
    const rejected = await getReading(id);
    expect(rejected?.rejectReason).toBe("Gage was underwater");
    expect(rejected?.reviewedAt).toBeInstanceOf(Date);

    await setStatus([id], "pending");
    const reset = await getReading(id);
    expect(reset?.rejectReason).toBeNull();
    expect(reset?.reviewedAt).toBeNull();
});

test("updateReading() changes the value but not the original", async () => {
    const { id } = await createReading(testInput, []);
    await updateReading(id, { gageHeightFt: 4 });

    const updated = await getReading(id);
    expect(updated?.gageHeightFt).toBe(4);
    expect(updated?.submittedGageHeightFt).toBe(3.5);
});
