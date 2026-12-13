/***************************************************************
 *
 *                src/lib/arcgis/fields.ts
 *
 *         Author: Zander
 *           Date: 12/01/2026
 *
 *        Summary: Converts between ArcGIS layer fields and our types
 *
 **************************************************************/

import { z } from "zod";
import { STATUSES } from "./schemas";
import type { NewReading, Reading, Site, ReadingFilters } from "./schemas";

const text = z.string().nullable().optional();
const number = z.number().nullable().optional();
// ArcGIS dates are milliseconds since 1970 (UTC).
const date = z.number().nullable().optional();

export const submissionAttributesSchema = z.object({
    OBJECTID: z.number().int(),
    siteId: z.string().min(1),
    status: z.enum(STATUSES),
    gageHeightFt: z.number(),
    observedAt: z.number(),
    submittedGageHeightFt: number,
    submittedObservedAt: date,
    waterDepth: number,
    monitorName: text,
    weather: text,
    conditions: text,
    notes: text,
    rejectReason: text,
    reviewedAt: date,
});

export function readingFromAttributes(attributes: unknown): Reading {
    const a = submissionAttributesSchema.parse(attributes);
    return {
        id: String(a.OBJECTID),
        siteId: a.siteId,
        status: a.status,
        gageHeightFt: a.gageHeightFt,
        observedAt: new Date(a.observedAt),
        // Rows created outside our app may not have the originals.
        submittedGageHeightFt: a.submittedGageHeightFt ?? a.gageHeightFt,
        submittedObservedAt: new Date(a.submittedObservedAt ?? a.observedAt),
        waterDepth: a.waterDepth ?? null,
        monitorName: a.monitorName ?? "",
        weather: a.weather ?? null,
        conditions: a.conditions ?? null,
        notes: a.notes ?? null,
        // Photos are attachments, loaded separately.
        photoUrl: null,
        rejectReason: a.rejectReason ?? null,
        reviewedAt: a.reviewedAt ? new Date(a.reviewedAt) : null,
    };
}

export function attributesForNewReading(input: NewReading) {
    return {
        siteId: input.siteId,
        status: "pending",
        gageHeightFt: input.gageHeightFt,
        observedAt: input.observedAt.getTime(),
        submittedGageHeightFt: input.gageHeightFt,
        submittedObservedAt: input.observedAt.getTime(),
        waterDepth: input.waterDepth,
        monitorName: input.monitorName,
        weather: input.weather,
        conditions: input.conditions,
        notes: input.notes,
    };
}

export const siteAttributesSchema = z.object({
    OBJECTID: z.number().int(),
    siteId: z.string().min(1),
    name: z.string().min(1),
    river: text,
    watershed: text,
    groupId: text,
    loggerSerial: text,
    staffGageNote: text,
    active: number,
});

// Query the sites layer with outSR 4326 so x and y are longitude and latitude.
export const siteFeatureSchema = z.object({
    attributes: siteAttributesSchema,
    geometry: z.object({ x: z.number(), y: z.number() }),
});

export function siteFromFeature(feature: unknown): Site {
    const { attributes: a, geometry } = siteFeatureSchema.parse(feature);
    return {
        id: a.siteId,
        name: a.name,
        river: a.river ?? null,
        watershed: a.watershed ?? null,
        groupId: a.groupId ?? null,
        loggerSerial: a.loggerSerial ?? null,
        staffGageNote: a.staffGageNote ?? null,
        // Missing counts as active, like the layer's default.
        active: a.active !== 0,
        latitude: geometry.y,
        longitude: geometry.x,
    };
}

// protects against bad input
export function buildWhere(filters: ReadingFilters = {}): string {
    const conditions: string[] = [];

    if (filters.status !== undefined) {
        const status = z.enum(STATUSES).parse(filters.status);
        conditions.push(`status = '${status}'`);
    }

    if (filters.siteId !== undefined) {
        if (/^[\w-]+$/.test(filters.siteId)) {
            conditions.push(`siteId = '${filters.siteId}'`);
        } else {
            conditions.push("1=0");
        }
    }

    if (conditions.length === 0) {
        return "1=1";
    }
    return conditions.join(" AND ");
}
