/***************************************************************
 *
 *                src/lib/arcgis/fields.test.ts
 *
 *         Author: Zander
 *           Date: 12/01/2026
 *
 *        Summary: Tests for converting ArcGIS fields to our types
 *
 **************************************************************/

import { expect, test } from "vitest";
import {
    attributesForNewReading,
    readingFromAttributes,
    siteFromFeature,
} from "./fields";

const row = {
    OBJECTID: 7,
    siteId: "charles",
    status: "approved",
    gageHeightFt: 4.25,
    observedAt: Date.UTC(2026, 10, 9, 14, 30),
    submittedGageHeightFt: 4.2,
    submittedObservedAt: Date.UTC(2026, 10, 9, 14, 30),
    waterDepth: null,
    monitorName: "Test Monitor",
    weather: "Sunny",
    conditions: null,
    notes: null,
    rejectReason: null,
    reviewedAt: Date.UTC(2026, 10, 10),
};

test("readingFromAttributes() converts ids and dates", () => {
    const reading = readingFromAttributes(row);
    expect(reading.id).toBe("7");
    expect(reading.observedAt.toISOString()).toBe("2026-11-09T14:30:00.000Z");
    expect(reading.reviewedAt).toBeInstanceOf(Date);
    expect(reading.submittedGageHeightFt).toBe(4.2);
});

test("readingFromAttributes() falls back when originals are missing", () => {
    const reading = readingFromAttributes({
        ...row,
        submittedGageHeightFt: null,
        submittedObservedAt: null,
        monitorName: null,
    });
    expect(reading.submittedGageHeightFt).toBe(4.25);
    expect(reading.submittedObservedAt).toEqual(reading.observedAt);
    expect(reading.monitorName).toBe("");
});

test("readingFromAttributes() rejects an unknown status", () => {
    expect(() =>
        readingFromAttributes({ ...row, status: "flagged" }),
    ).toThrow();
});

test("attributesForNewReading() starts pending and copies the originals", () => {
    const attributes = attributesForNewReading({
        siteId: "charles",
        gageHeightFt: 3.5,
        observedAt: new Date(Date.UTC(2026, 10, 9)),
        waterDepth: null,
        monitorName: "Test Monitor",
        weather: null,
        conditions: null,
        notes: null,
    });
    expect(attributes.status).toBe("pending");
    expect(attributes.submittedGageHeightFt).toBe(3.5);
    expect(attributes.submittedObservedAt).toBe(attributes.observedAt);
});

test("siteFromFeature() reads coordinates and the active flag", () => {
    const site = siteFromFeature({
        attributes: {
            OBJECTID: 1,
            siteId: "charles",
            name: "Charles",
            active: 0,
        },
        geometry: { x: -71.24, y: 42.37 },
    });
    expect(site.latitude).toBe(42.37);
    expect(site.longitude).toBe(-71.24);
    expect(site.active).toBe(false);
});
