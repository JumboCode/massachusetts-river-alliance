/***************************************************************
 *
 *                src/app/api/logger-uploads/route.test.ts
 *
 *         Author: Tycho, Tanish
 *           Date: 12/4/2026
 *
 *        Summary: Checks logger upload validation and warnings
 *
 **************************************************************/

import { readFileSync } from "node:fs";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { getSites } from "@/lib/arcgis";
import { MAX_UPLOAD_BYTES, MAX_UPLOAD_MESSAGE } from "@/lib/hobo";
import { createLoggerUpload, rawKeyFor } from "@/lib/logger-uploads";
import { putRaw } from "@/lib/raw-store";
import { POST } from "./route";

vi.mock("@/lib/arcgis", () => ({ getSites: vi.fn() }));
vi.mock("@/lib/raw-store", () => ({ putRaw: vi.fn() }));
vi.mock("@/lib/logger-uploads", () => ({
    createLoggerUpload: vi.fn(),
    rawKeyFor: vi.fn(),
}));

const url = "http://localhost:3000/api/logger-uploads";
const key = "logger-files/charles/2026-12-04-1a2b3c4d.csv";
const basic = readFileSync("sample-data/logger-files/edge-cases/basic.csv");

const site = {
    id: "charles",
    name: "Charles River",
    active: true,
    loggerSerial: "21004501",
    latitude: 42,
    longitude: -71,
    river: null,
    watershed: null,
    groupId: null,
    staffGageNote: null,
};

function form(values: Record<string, string> = {}, bytes = basic) {
    const data = new FormData();
    data.set("file", new File([new Uint8Array(bytes)], "logger.csv"));

    for (const [field, value] of Object.entries({
        siteId: "charles",
        staffGageFt: "1.25",
        staffDate: "2026-01-15",
        staffTime: "14:30",
        ...values,
    })) {
        data.set(field, value);
    }

    return data;
}

function send(data = form()) {
    return POST(new Request(url, { method: "POST", body: data }));
}

function expectNoSave() {
    expect(putRaw).not.toHaveBeenCalled();
    expect(createLoggerUpload).not.toHaveBeenCalled();
}

beforeEach(() => {
    vi.resetAllMocks();
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-12-04T17:00:00Z"));

    vi.mocked(getSites).mockResolvedValue([site]);
    vi.mocked(rawKeyFor).mockReturnValue(key);
    vi.mocked(putRaw).mockResolvedValue();

    vi.mocked(createLoggerUpload).mockImplementation(async (input) => ({
        ...input,
        id: "00000000-0000-0000-0000-000000000000",
        status: "pending",
        createdAt: new Date(),
    }));
});

afterEach(() => vi.useRealTimers());

it("accepts a valid upload and saves the original bytes", async () => {
    const response = await send();

    expect(response.status).toBe(201);
    expect(await response.json()).toEqual({
        id: "00000000-0000-0000-0000-000000000000",
        serial: "21004501",
        rowCount: 4,
        firstAt: "2026-01-15T19:00:00.000Z",
        lastAt: "2026-01-15T19:45:00.000Z",
    });

    expect(putRaw).toHaveBeenCalledExactlyOnceWith(key, new Uint8Array(basic));

    expect(createLoggerUpload).toHaveBeenCalledExactlyOnceWith(
        expect.objectContaining({
            siteId: "charles",
            rawKey: key,
            staffGageFt: 1.25,
            staffAt: new Date("2026-01-15T19:30:00Z"),
            warnings: [],
        }),
    );
});

it.each([
    { serial: "999", time: "14:30", warning: "doesn't match" },
    { serial: "21004501", time: "17:00", warning: "one hour" },
])(
    "saves the $warning warning only on the record",
    async ({ serial, time, warning }) => {
        vi.mocked(getSites).mockResolvedValue([
            { ...site, loggerSerial: serial },
        ]);

        const response = await send(form({ staffTime: time }));

        expect(response.status).toBe(201);
        expect(await response.json()).not.toHaveProperty("warnings");

        expect(vi.mocked(createLoggerUpload).mock.calls[0][0].warnings).toEqual(
            [expect.stringContaining(warning)],
        );
    },
);

it("refuses a pressure-only file", async () => {
    const bytes = readFileSync(
        "sample-data/logger-files/edge-cases/pressure_only.csv",
    );

    const response = await send(form({}, bytes));

    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({
        errors: { file: ["No water level column"] },
    });

    expectNoSave();
});

it.each([
    { siteId: "unknown", active: true },
    { siteId: "charles", active: false },
])("refuses unknown or inactive sites", async ({ siteId, active }) => {
    vi.mocked(getSites).mockResolvedValue([{ ...site, active }]);

    const response = await send(form({ siteId }));

    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({
        errors: { siteId: ["Choose a site from the list"] },
    });

    expectNoSave();
});

it("refuses a future staff time", async () => {
    const response = await send(form({ staffDate: "2026-12-05" }));

    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({
        errors: {
            staffTime: ["The staff gage reading can't be in the future"],
        },
    });

    expectNoSave();
});

it.each(["file", "siteId", "staffGageFt", "staffDate", "staffTime"])(
    "requires %s",
    async (field) => {
        const data = form();
        data.delete(field);

        const response = await send(data);

        expect(response.status).toBe(400);
        expect(await response.json()).toEqual({
            errors: { [field]: ["This field is required"] },
        });

        expectNoSave();
    },
);

it.each([true, false])(
    "rejects an oversized body with Content-Length: %s",
    async (withLength) => {
        let reads = 0;

        const body = new ReadableStream(
            {
                pull(controller) {
                    controller.enqueue(
                        new Uint8Array(reads++ === 0 ? MAX_UPLOAD_BYTES : 1),
                    );
                },
            },
            { highWaterMark: 0 },
        );

        const headers = new Headers({
            "content-type": "multipart/form-data; boundary=test",
        });

        if (withLength) {
            headers.set("content-length", String(MAX_UPLOAD_BYTES + 1));
        }

        const response = await POST(
            new Request(url, {
                method: "POST",
                body,
                headers,
                duplex: "half",
            } as RequestInit),
        );

        expect(response.status).toBe(413);
        expect(await response.json()).toEqual({
            errors: { file: [MAX_UPLOAD_MESSAGE] },
        });

        expect(reads).toBe(withLength ? 0 : 2);
        expectNoSave();
    },
);
