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
    buildWhere,
} from "./fields";
import { toPublicReading } from "./schemas";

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

test("buildWhere() with no filters", () => {
    expect(buildWhere({})).toBe("1=1");
});

test("buildWhere() with both filters", () => {
    expect(buildWhere({ status: "approved", siteId: "charles" })).toBe(
        "status = 'approved' AND siteId = 'charles'",
    );
});

test("buildWhere() with an invalid siteID", () => {
    expect(buildWhere({ siteId: "x' OR '1'='1" })).toBe("1=0");
});

test("buildWhere() with an unknown status", () => {
    expect(() => buildWhere({ status: "banana" as never })).toThrow();
});

test("toPublicReading() never includes personal fields", () => {
    const personal = {
        monitorName: "Secret Monitor",
        notes: "Private note",
        rejectReason: "Private reject reason",
        waterDepth: 9.87,
        submittedGageHeightFt: 8.76,
        submittedObservedAt: Date.UTC(2026, 10, 8),
        reviewedAt: Date.UTC(2026, 10, 10),
    };
    const publicReading = toPublicReading(
        readingFromAttributes({ ...row, ...personal }),
    );

    // status is stripped too, and photoUrl is always null coming out of
    // readingFromAttributes, so check both by name.
    for (const field of [...Object.keys(personal), "status", "photoUrl"]) {
        expect(publicReading).not.toHaveProperty(field);
    }

    const text = JSON.stringify(publicReading);
    expect(text).not.toContain("Secret Monitor");
    expect(text).not.toContain("Private note");
    expect(text).not.toContain("Private reject reason");
});
