/***************************************************************
 *
 *                src/app/api/submissions/route.test.ts
 *        Author: Will
 *          Date: 12/08/2026
 *        Summary: Tests for the submissions API, what it saves and
 *                 everything it refuses without writing
 *
 **************************************************************/

import { beforeEach, describe, expect, it, vi } from "vitest";
import { createReading, getSites } from "@/lib/arcgis";
import type { Reading, Site } from "@/lib/arcgis/schemas";
import { SITES } from "@/lib/sites";
import { POST } from "./route";

vi.mock("@/lib/arcgis", async () => ({
    ...(await vi.importActual("@/lib/arcgis/schemas")),
    getSites: vi.fn(),
    createReading: vi.fn(),
}));

const KB = 1024;
const SITE_ID = SITES[0].id;

function site(active: boolean): Site {
    return {
        id: SITE_ID,
        name: "Test site",
        river: null,
        watershed: null,
        groupId: null,
        loggerSerial: null,
        staffGageNote: null,
        active,
        latitude: 42.36,
        longitude: -71.06,
    };
}

// A file that starts with the JPEG bytes FF D8 FF.
function jpeg(bytes = 10 * KB, name = "IMG_0001.jpg") {
    const data = new Uint8Array(bytes);
    data.set([0xff, 0xd8, 0xff, 0xe0]);
    return new File([data], name, { type: "image/jpeg" });
}

// A PNG renamed to .jpg.
function fakeJpeg() {
    const data = new Uint8Array(10 * KB);
    data.set([0x89, 0x50, 0x4e, 0x47]);
    return new File([data], "sneaky.jpg", { type: "image/jpeg" });
}

function validFields(): Record<string, string> {
    return {
        siteId: SITE_ID,
        gageHeightFt: "4.82",
        date: "2026-12-07",
        time: "14:30",
        monitorName: "TEST Monitor",
        monitorEmail: "test@example.com",
        weather: "Sunny",
        conditions: "",
        notes: "",
    };
}

async function post(fields = validFields(), photos: File[] = []) {
    const formData = new FormData();
    for (const [key, value] of Object.entries(fields)) {
        formData.append(key, value);
    }
    for (const photo of photos) formData.append("photos", photo);

    // Encode the form data into a finished Blob first. A Request built
    // straight from FormData streams it piece by piece, and Node throws
    // "ReadableStream is already closed" when the route cancels that
    // stream for a body over 4.5 MB. Real uploads don't have this problem.
    const encoded = new Response(formData);
    const body = await encoded.blob();
    return POST(
        new Request("http://localhost/api/submissions", {
            method: "POST",
            headers: {
                "Content-Type": encoded.headers.get("Content-Type") ?? "",
            },
            body,
        }),
    );
}

async function errorsOf(res: Response) {
    return (await res.json()).errors;
}

beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(getSites).mockResolvedValue([site(true)]);
    vi.mocked(createReading).mockResolvedValue({} as Reading);
});

describe("POST /api/submissions", () => {
    it("saves a valid submission with renamed photos", async () => {
        const res = await post(validFields(), [
            jpeg(),
            jpeg(10 * KB, "my-house.jpg"),
        ]);

        expect(res.status).toBe(201);
        expect(createReading).toHaveBeenCalledTimes(1);

        const [reading, photos] = vi.mocked(createReading).mock.calls[0];
        expect(reading).toEqual({
            siteId: SITE_ID,
            gageHeightFt: 4.82,
            // 2:30 PM in Massachusetts in December is 19:30 UTC.
            observedAt: new Date("2026-12-07T19:30:00Z"),
            waterDepth: null,
            monitorName: "TEST Monitor",
            weather: "Sunny",
            conditions: null,
            notes: null,
        });
        expect(reading).not.toHaveProperty("monitorEmail");
        expect(photos.map((p) => p.name)).toEqual([
            "photo-1.jpg",
            "photo-2.jpg",
        ]);
    });

    it("refuses 6 photos", async () => {
        const res = await post(
            validFields(),
            Array.from({ length: 6 }, () => jpeg()),
        );

        expect(res.status).toBe(400);
        expect((await errorsOf(res)).photos).toEqual([
            "You can add up to 5 photos.",
        ]);
        expect(createReading).not.toHaveBeenCalled();
    });

    it("refuses a photo that isn't really a JPEG", async () => {
        const res = await post(validFields(), [fakeJpeg()]);

        expect(res.status).toBe(400);
        expect((await errorsOf(res)).photos).toEqual([
            "Photos must be JPEG images.",
        ]);
        expect(createReading).not.toHaveBeenCalled();
    });

    it("refuses a photo over 1 MB", async () => {
        const res = await post(validFields(), [jpeg(1024 * KB + 1)]);

        expect(res.status).toBe(400);
        expect((await errorsOf(res)).photos).toEqual([
            "Each photo must be 1 MB or smaller.",
        ]);
        expect(createReading).not.toHaveBeenCalled();
    });

    it("refuses a body over 4.5 MB", async () => {
        // Each photo is under 1 MB, but five together pass 4.5 MB.
        const photos = Array.from({ length: 5 }, () => jpeg(950 * KB));
        const res = await post(validFields(), photos);

        expect(res.status).toBe(413);
        expect((await errorsOf(res)).photos).toEqual([
            "Your photos are too large to send. Remove one and try again.",
        ]);
        expect(createReading).not.toHaveBeenCalled();
    });

    it("refuses a body that isn't form data", async () => {
        const res = await POST(
            new Request("http://localhost/api/submissions", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(validFields()),
            }),
        );

        expect(res.status).toBe(400);
        expect((await errorsOf(res)).form).toEqual(["Invalid request"]);
        expect(createReading).not.toHaveBeenCalled();
    });

    it("refuses a missing field", async () => {
        const res = await post({ ...validFields(), monitorName: "" });

        expect(res.status).toBe(400);
        expect((await errorsOf(res)).monitorName).toEqual([
            "This field is required",
        ]);
        expect(createReading).not.toHaveBeenCalled();
    });

    it("refuses an inactive site", async () => {
        vi.mocked(getSites).mockResolvedValue([site(false)]);

        const res = await post();

        expect(res.status).toBe(400);
        expect((await errorsOf(res)).siteId).toEqual([
            "Choose a site from the list",
        ]);
        expect(createReading).not.toHaveBeenCalled();
    });

    it("answers 502 when the save fails", async () => {
        vi.mocked(createReading).mockRejectedValue(new Error("ArcGIS down"));

        const res = await post();

        expect(res.status).toBe(502);
        expect((await errorsOf(res)).form).toEqual([
            "We couldn't save your measurement. Please try again.",
        ]);
    });
});
