/***************************************************************
 *
 *                src/lib/arcgis/index.ts
 *
 *         Author: Zander
 *           Date: 12/01/2026
 *
 *        Summary: The only way the app reads and writes sites and
 *                 readings, with either the sample data or ArcGIS
 *
 **************************************************************/

import "server-only";
import { cacheLife, cacheTag, revalidateTag } from "next/cache";
import { env } from "@/lib/env";
import * as fake from "./fake";
import * as live from "./live";
import { toPublicReading } from "./schemas";
import type {
    NewReading,
    PublicReading,
    Reading,
    ReadingFilters,
    Status,
} from "./schemas";

export * from "./schemas";

const impl: typeof fake = env.ARCGIS_DATA === "fake" ? fake : live;

// Public reads are cached and every write clears them. The 15 minutes
// catches edits made directly in ArcGIS Online. Admin reads are never cached.
const TAGS = { sites: "sites", readings: "readings" } as const;

function clearReadingCaches() {
    revalidateTag(TAGS.readings, { expire: 0 });
}

export async function getSites() {
    "use cache";
    cacheTag(TAGS.sites);
    cacheLife({ revalidate: 15 * 60 });
    return impl.getSites();
}

export async function isActiveSite(id: string): Promise<boolean> {
    const sites = await getSites();
    return sites.some((site) => site.id === id && site.active);
}

export async function getApprovedReadings(
    siteId?: string,
): Promise<PublicReading[]> {
    "use cache";
    cacheTag(TAGS.readings);
    cacheLife({ revalidate: 15 * 60 });
    const readings = await impl.getReadings({ status: "approved", siteId });
    return readings.map(toPublicReading);
}

export function getReadings(filters: ReadingFilters = {}): Promise<Reading[]> {
    return impl.getReadings(filters);
}

export function getReading(id: string): Promise<Reading | null> {
    return impl.getReading(id);
}

export async function createReading(input: NewReading, photos: File[]) {
    const reading = await impl.createReading(input, photos);
    clearReadingCaches();
    return reading;
}

export async function setStatus(
    ids: string[],
    status: Status,
    rejectReason: string | null = null,
) {
    await impl.setStatus(ids, status, rejectReason);
    clearReadingCaches();
}

export async function updateReading(
    id: string,
    changes: Partial<Pick<Reading, "gageHeightFt" | "observedAt">>,
) {
    await impl.updateReading(id, changes);
    clearReadingCaches();
}
