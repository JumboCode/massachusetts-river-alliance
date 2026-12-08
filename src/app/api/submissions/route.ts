/***************************************************************
 *
 *                src/app/api/submissions/route.ts
 *
 *         Author: Helen and Micah
 *           Date: 10/23/2026
 *         Edited by: Will
 *           Date: 12/08/2026
 *
 *        Summary: API that receives new measurements and saves them
 *                 as pending readings with up to 5 photos
 *
 **************************************************************/

import { z } from "zod";
import { createReading, getSites } from "@/lib/arcgis";
import {
    MAX_PHOTO_BYTES,
    MAX_PHOTOS,
    type NewReading,
    submissionSchema,
} from "@/lib/arcgis/schemas";
import { massTimeToDate } from "@/lib/time";

const MAX_BODY_BYTES = 4.5 * 1024 * 1024;

async function readBody(request: Request): Promise<Blob | "too-large" | null> {
    if (!request.body) return null;

    const reader = request.body.getReader();
    const chunks: BlobPart[] = [];
    let size = 0;

    while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        size += value.byteLength;
        if (size > MAX_BODY_BYTES) {
            await reader.cancel();
            return "too-large";
        }
        chunks.push(value);
    }

    return new Blob(chunks);
}

async function isJpeg(photo: File) {
    const bytes = new Uint8Array(await photo.slice(0, 3).arrayBuffer());
    return bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
}

function textOrNull(value: string | undefined) {
    const trimmed = value?.trim();
    return trimmed ? trimmed : null;
}

export async function POST(request: Request) {
    const body = await readBody(request);
    if (body === "too-large") {
        return Response.json(
            {
                errors: {
                    photos: [
                        "Your photos are too large to send. Remove one and try again.",
                    ],
                },
            },
            { status: 413 },
        );
    }

    const formData = body
        ? await new Response(body, { headers: request.headers })
              .formData()
              .catch(() => null)
        : null;
    if (!formData) {
        return Response.json(
            { errors: { form: ["Invalid request"] } },
            { status: 400 },
        );
    }

    const photoEntries = formData.getAll("photos");
    if (photoEntries.length > MAX_PHOTOS) {
        return Response.json(
            { errors: { photos: ["You can add up to 5 photos."] } },
            { status: 400 },
        );
    }

    const photos = photoEntries.filter(
        (entry): entry is File => entry instanceof File,
    );
    if (photos.length !== photoEntries.length) {
        return Response.json(
            { errors: { photos: ["Photos must be JPEG images."] } },
            { status: 400 },
        );
    }
    if (photos.some((photo) => photo.size > MAX_PHOTO_BYTES)) {
        return Response.json(
            { errors: { photos: ["Each photo must be 1 MB or smaller."] } },
            { status: 400 },
        );
    }
    for (const photo of photos) {
        if (!(await isJpeg(photo))) {
            return Response.json(
                { errors: { photos: ["Photos must be JPEG images."] } },
                { status: 400 },
            );
        }
    }

    const text = (name: string) => {
        const value = formData.get(name);
        return typeof value === "string" ? value : undefined;
    };
    const gageHeightFt = text("gageHeightFt");

    const result = submissionSchema.safeParse({
        siteId: text("siteId"),
        gageHeightFt:
            gageHeightFt === undefined || gageHeightFt.trim() === ""
                ? undefined
                : Number(gageHeightFt),
        date: text("date"),
        time: text("time"),
        monitorName: text("monitorName"),
        monitorEmail: text("monitorEmail"),
        weather: text("weather"),
        conditions: text("conditions"),
        notes: text("notes"),
    });

    if (!result.success) {
        return Response.json(
            { errors: z.flattenError(result.error).fieldErrors },
            { status: 400 },
        );
    }

    const submission = result.data;

    try {
        const sites = await getSites();
        const site = sites.find((s) => s.id === submission.siteId);
        if (!site?.active) {
            return Response.json(
                { errors: { siteId: ["Choose a site from the list"] } },
                { status: 400 },
            );
        }

        const reading: NewReading = {
            siteId: submission.siteId,
            gageHeightFt: submission.gageHeightFt,
            observedAt: massTimeToDate(submission.date, submission.time),
            waterDepth: null,
            monitorName: submission.monitorName,
            weather: textOrNull(submission.weather),
            conditions: textOrNull(submission.conditions),
            notes: textOrNull(submission.notes),
        };

        const renamed = photos.map(
            (photo, i) =>
                new File([photo], `photo-${i + 1}.jpg`, {
                    type: "image/jpeg",
                }),
        );

        await createReading(reading, renamed);
    } catch {
        return Response.json(
            {
                errors: {
                    form: [
                        "We couldn't save your measurement. Please try again.",
                    ],
                },
            },
            { status: 502 },
        );
    }

    return Response.json({ message: "Submission received" }, { status: 201 });
}
