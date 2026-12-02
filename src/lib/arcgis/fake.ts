/***************************************************************
 *
 *                src/lib/arcgis/fake.ts
 *
 *         Author: Caitlyn, Tanish, Zander
 *           Date: 11/10/2026
 *
 *        Summary: In-memory sites and readings for ARCGIS_DATA=fake
 *
 **************************************************************/

import type {
    NewReading,
    Reading,
    ReadingFilters,
    Site,
    Status,
} from "./schemas";

const SITES: Site[] = [
    site("mystic", "Mystic River at Medford", "Mystic River", 42.42, -71.11),
    site(
        "charles",
        "Charles River at Waltham",
        "Charles River",
        42.37,
        -71.24,
        "21004501",
    ),
    site("nashua", "Nashua River at Groton", "Nashua River", 42.61, -71.57),
    site(
        "neponset",
        "Neponset River at Milton",
        "Neponset River",
        42.26,
        -71.07,
        "21010501",
    ),
    site(
        "taunton",
        "Taunton River at Bridgewater",
        "Taunton River",
        41.97,
        -70.97,
    ),
];

function site(
    id: string,
    name: string,
    river: string,
    latitude: number,
    longitude: number,
    loggerSerial: string | null = null,
): Site {
    return {
        id,
        name,
        river,
        watershed: null,
        groupId: null,
        loggerSerial,
        staffGageNote: null,
        active: true,
        latitude,
        longitude,
    };
}

type SampleReading = Omit<
    Reading,
    | "submittedGageHeightFt"
    | "submittedObservedAt"
    | "waterDepth"
    | "rejectReason"
    | "reviewedAt"
>;

function withDefaults(reading: SampleReading): Reading {
    return {
        ...reading,
        submittedGageHeightFt: reading.gageHeightFt,
        submittedObservedAt: reading.observedAt,
        waterDepth: null,
        rejectReason: null,
        reviewedAt: null,
    };
}

const shared = globalThis as typeof globalThis & { fakeReadings?: Reading[] };

const READINGS: Reading[] = (shared.fakeReadings ??= (
    [
        {
            id: "sample-id",
            siteId: "mystic",
            status: "approved",
            gageHeightFt: 10.5,
            observedAt: new Date("2026-09-27T14:42:00Z"),
            monitorName: "Sample Monitor",
            weather: "Sunny",
            conditions: "Clear",
            notes: "Sample notes",
            photoUrl: "/logo-waves.png",
        },
        {
            id: "sample-id-2",
            siteId: "charles",
            status: "pending",
            gageHeightFt: 12.3,
            observedAt: new Date("2026-08-27T14:42:00Z"),
            monitorName: "Sample Monitor 2",
            weather: "Cloudy",
            conditions: "Overcast",
            notes: "Sample notes 2",
            photoUrl: "/logo-waves.png",
        },
        {
            id: "sample-id-3",
            siteId: "nashua",
            status: "pending",
            gageHeightFt: 20.3,
            observedAt: new Date("2026-10-28T14:42:00Z"),
            monitorName: "Sample Monitor 3",
            weather: "Sunny",
            conditions: "Overcast",
            notes: "Sample notes 3",
            photoUrl: "/logo-waves.png",
        },
        {
            id: "sample-id-4",
            siteId: "neponset",
            status: "approved",
            gageHeightFt: 4.7,
            observedAt: new Date("2026-10-10T14:42:00Z"),
            monitorName: "Sample Monitor 4",
            weather: "Cloudy",
            conditions: "Overcast",
            notes: "Sample notes 4",
            photoUrl: "/logo-waves.png",
        },
        {
            id: "sample-id-5",
            siteId: "charles",
            status: "approved",
            gageHeightFt: 6,
            observedAt: new Date("2026-10-11T14:42:00Z"),
            monitorName: "Sample Monitor 5",
            weather: "Sunny",
            conditions: "Overcast",
            notes: "Sample notes 5",
            photoUrl: "/logo-waves.png",
        },
        {
            id: "sample-id-6",
            siteId: "charles",
            status: "pending",
            gageHeightFt: 7.2,
            observedAt: new Date("2026-07-30T14:42:00Z"),
            monitorName: "Sample Monitor 6",
            weather: "Cloudy",
            conditions: "Overcast",
            notes: "Sample notes 6",
            photoUrl: "/logo-waves.png",
        },
        {
            id: "sample-id-7",
            siteId: "mystic",
            status: "rejected",
            gageHeightFt: 12.4,
            observedAt: new Date("2026-04-05T14:42:00Z"),
            monitorName: "Sample Monitor 7",
            weather: "Sunny",
            conditions: "Overcast",
            notes: "Sample notes 7",
            photoUrl: "/logo-waves.png",
        },
        {
            id: "sample-id-8",
            siteId: "nashua",
            status: "approved",
            gageHeightFt: 10.12,
            observedAt: new Date("2026-04-10T14:42:00Z"),
            monitorName: "Sample Monitor 8",
            weather: "Cloudy",
            conditions: "Overcast",
            notes: "Sample notes 8",
            photoUrl: "/logo-waves.png",
        },
    ] satisfies SampleReading[]
).map(withDefaults));

export async function getSites(): Promise<Site[]> {
    return SITES;
}

export async function getReadings(
    filters: ReadingFilters = {},
): Promise<Reading[]> {
    return READINGS.filter(
        (reading) =>
            (!filters.status || reading.status === filters.status) &&
            (!filters.siteId || reading.siteId === filters.siteId),
    ).sort((a, b) => b.observedAt.getTime() - a.observedAt.getTime());
}

export async function getReading(id: string): Promise<Reading | null> {
    return READINGS.find((reading) => reading.id === id) ?? null;
}

export async function createReading(
    input: NewReading,
    // eslint-disable-next-line @typescript-eslint/no-unused-vars -- same signature as live.ts
    photos: File[],
): Promise<Reading> {
    const reading: Reading = {
        ...input,
        id: crypto.randomUUID(),
        status: "pending",
        submittedGageHeightFt: input.gageHeightFt,
        submittedObservedAt: input.observedAt,
        photoUrl: null,
        rejectReason: null,
        reviewedAt: null,
    };
    READINGS.push(reading);
    return reading;
}

export async function setStatus(
    ids: string[],
    status: Status,
    rejectReason: string | null = null,
): Promise<void> {
    for (const reading of READINGS) {
        if (!ids.includes(reading.id)) continue;
        reading.status = status;
        reading.rejectReason = status === "rejected" ? rejectReason : null;
        reading.reviewedAt = status === "pending" ? null : new Date();
    }
}

export async function updateReading(
    id: string,
    changes: Partial<Pick<Reading, "gageHeightFt" | "observedAt">>,
): Promise<void> {
    const reading = READINGS.find((r) => r.id === id);
    if (reading) Object.assign(reading, changes);
}
