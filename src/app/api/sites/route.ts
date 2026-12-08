/***************************************************************
 *
 *                src/app/api/logger-uploads/route.ts
 *
 *         Author: Tycho, Tanish
 *           Date: 12/4/2026
 *
 *        Summary: Receives and validates HOBO logger uploads
 *
 **************************************************************/

import { TZDate } from "@date-fns/tz";
import { z } from "zod";
import { getSites } from "@/lib/arcgis";
import {
    HoboFormatError,
    MAX_UPLOAD_BYTES,
    MAX_UPLOAD_MESSAGE,
    parseHoboExport,
} from "@/lib/hobo";
import { createLoggerUpload, rawKeyFor } from "@/lib/logger-uploads";
import { putRaw } from "@/lib/raw-store";
import { TIME_ZONE } from "@/lib/time";

const REQUIRED = "This field is required";
const required = () => z.string({ error: REQUIRED }).trim().min(1, REQUIRED);

const fields = z.object({
    file: z.file({ error: REQUIRED }),
    siteId: required(),
    staffGageFt: required().transform(Number).pipe(z.number().min(-5).max(50)),
    staffDate: required().pipe(z.iso.date("Enter a valid date")),
    staffTime: required().pipe(
        z.iso.time({ precision: -1, error: "Enter a valid time" }),
    ),
});

function failure(field: string, message: string, status = 400) {
    return Response.json({ errors: { [field]: [message] } }, { status });
}

export async function POST(request: Request) {
    if (Number(request.headers.get("content-length")) > MAX_UPLOAD_BYTES) {
        return failure("file", MAX_UPLOAD_MESSAGE, 413);
    }

    const reader = request.body?.getReader();

    if (!reader) return failure("form", "Invalid request");

    const chunks: BlobPart[] = [];
    let size = 0;
    let form: FormData;

    try {
        while (true) {
            const { done, value } = await reader.read();

            if (done) break;

            size += value.byteLength;

            if (size > MAX_UPLOAD_BYTES) {
                void reader.cancel().catch(() => undefined);
                return failure("file", MAX_UPLOAD_MESSAGE, 413);
            }

            chunks.push(new Uint8Array(value));
        }

        form = await new Response(new Blob(chunks), {
            headers: request.headers,
        }).formData();
    } catch {
        return failure("form", "Invalid request");
    } finally {
        reader.releaseLock();
    }

    const result = fields.safeParse(
        Object.fromEntries(
            ["file", "siteId", "staffGageFt", "staffDate", "staffTime"].map(
                (field) => [field, form.get(field) ?? undefined],
            ),
        ),
    );

    if (!result.success) {
        return Response.json(
            { errors: z.flattenError(result.error).fieldErrors },
            { status: 400 },
        );
    }

    const { file, siteId, staffGageFt, staffDate, staffTime } = result.data;

    const site = (await getSites()).find(
        (candidate) => candidate.id === siteId && candidate.active,
    );

    if (!site) return failure("siteId", "Choose a site from the list");

    const [year, month, day] = staffDate.split("-").map(Number);
    const [hours, minutes] = staffTime.split(":").map(Number);

    const staffAt = new Date(
        new TZDate(year, month - 1, day, hours, minutes, TIME_ZONE).getTime(),
    );

    if (staffAt.getTime() > Date.now()) {
        return failure(
            "staffTime",
            "The staff gage reading can't be in the future",
        );
    }

    const bytes = new Uint8Array(await file.arrayBuffer());
    let parsed;

    try {
        parsed = parseHoboExport(new TextDecoder().decode(bytes));
    } catch (error) {
        if (error instanceof HoboFormatError) {
            return failure("file", error.message);
        }

        throw error;
    }

    const warnings: string[] = [];

    if (site.loggerSerial && site.loggerSerial !== parsed.serial) {
        warnings.push(
            `The file's logger serial (${parsed.serial}) doesn't match this site's logger serial (${site.loggerSerial}).`,
        );
    }

    if (
        parsed.readings.every(
            (reading) =>
                Math.abs(reading.at.getTime() - staffAt.getTime()) >
                60 * 60_000,
        )
    ) {
        warnings.push(
            "The staff gage reading is more than one hour from the nearest logger reading.",
        );
    }

    const rawKey = rawKeyFor(siteId, new Date());

    await putRaw(rawKey, bytes);

    const { serial, rowCount, firstAt, lastAt } = parsed;

    const record = await createLoggerUpload({
        siteId,
        rawKey,
        serial,
        rowCount,
        firstAt,
        lastAt,
        staffGageFt,
        staffAt,
        warnings,
    });

    return Response.json(
        { id: record.id, serial, rowCount, firstAt, lastAt },
        { status: 201 },
    );
}
