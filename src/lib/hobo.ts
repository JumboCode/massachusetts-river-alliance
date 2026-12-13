/***************************************************************
 *
 *                src/lib/hobo.ts
 *
 *         Author: Tycho, Tanish
 *           Date: 12/4/2026
 *
 *        Summary: API for HOBO logger export
 *
 **************************************************************/

export const MAX_UPLOAD_BYTES = 4_000_000;
export const MAX_UPLOAD_MESSAGE = "The file is too large. The limit is 4 MB.";

export class HoboFormatError extends Error {
    constructor(message: string) {
        super(message);
        this.name = "HoboFormatError";
    }
}

export type HoboReading = { at: Date; waterLevelFt: number };

export type HoboExport = {
    serial: string;
    readings: HoboReading[];
    rowCount: number;
    firstAt: Date;
    lastAt: Date;
};

function cells(line: string): string[] {
    const result: string[] = [];
    let cell = "";
    let quoted = false;
    let closed = false;

    for (let i = 0; i < line.length; i++) {
        const char = line[i];

        if (quoted) {
            if (char !== '"') {
                cell += char;
            } else if (line[i + 1] === '"') {
                cell += '"';
                i++;
            } else {
                quoted = false;
                closed = true;
            }
        } else if (char === ",") {
            result.push(cell.trim());
            cell = "";
            closed = false;
        } else if (char === '"' && !cell.trim() && !closed) {
            cell = "";
            quoted = true;
        } else if (char === '"' || (closed && char.trim())) {
            throw new HoboFormatError("Invalid CSV format");
        } else {
            cell += char;
        }
    }

    if (quoted) throw new HoboFormatError("Invalid CSV format");

    result.push(cell.trim());
    return result;
}

function parseTime(value: string, offsetMinutes: number): Date | null {
    const match =
        /^(\d{2})\/(\d{2})\/(\d{2}) (\d{2}):(\d{2}):(\d{2}) (AM|PM)$/i.exec(
            value,
        );

    if (!match) return null;

    const [, month, day, year, hour, minute, second, period] = match;
    const h = Number(hour);

    if (h < 1 || h > 12 || Number(minute) > 59 || Number(second) > 59) {
        return null;
    }

    const y = 2000 + Number(year);
    const m = Number(month) - 1;
    const d = Number(day);

    const utc = new Date(
        Date.UTC(
            y,
            m,
            d,
            (h % 12) + (period.toUpperCase() === "PM" ? 12 : 0),
            Number(minute),
            Number(second),
        ),
    );

    if (
        utc.getUTCFullYear() !== y ||
        utc.getUTCMonth() !== m ||
        utc.getUTCDate() !== d
    ) {
        return null;
    }

    return new Date(utc.getTime() - offsetMinutes * 60_000);
}

export function parseHoboExport(text: string): HoboExport {
    const lines = text
        .replace(/^\uFEFF/, "")
        .split(/\r\n|\r|\n/)
        .filter((line) => line.trim());

    if (!lines.length) throw new HoboFormatError("The file is empty");

    const headerIndex = /^"?Plot Title:/i.test(lines[0]) ? 1 : 0;
    const header = cells(lines[headerIndex] ?? "");

    const levelIndex = header.findIndex((cell) =>
        /^Water Level,\s*ft\b/i.test(cell),
    );

    if (levelIndex < 0) {
        throw new HoboFormatError("No water level column");
    }

    const serial = /\bLGR S\/N:\s*(\d+)\b/i.exec(header[levelIndex])?.[1];

    if (!serial) {
        throw new HoboFormatError("No logger serial number found");
    }

    const timeIndex = header.findIndex((cell) => /^Date Time\b/i.test(cell));
    const offset = /\bGMT([+-])(\d{2}):(\d{2})\s*$/i.exec(
        header[timeIndex] ?? "",
    );

    if (!offset || Number(offset[2]) > 23 || Number(offset[3]) > 59) {
        throw new HoboFormatError(
            "No valid date/time column with a GMT offset",
        );
    }

    const offsetMinutes =
        (Number(offset[2]) * 60 + Number(offset[3])) *
        (offset[1] === "-" ? -1 : 1);

    const readings: HoboReading[] = [];
    let badTimes = 0;
    let firstBadTime = "";

    for (const line of lines.slice(headerIndex + 1)) {
        const row = cells(line);
        const time = row[timeIndex] ?? "";
        const at = parseTime(time, offsetMinutes);

        if (!at) {
            if (!badTimes) firstBadTime = time;
            badTimes++;
            continue;
        }

        const level = row[levelIndex] ?? "";

        if (!/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)$/.test(level)) continue;

        const waterLevelFt = Number(level);

        if (Number.isFinite(waterLevelFt)) {
            readings.push({ at, waterLevelFt });
        }
    }

    if (badTimes) {
        throw new HoboFormatError(
            `${badTimes} ${badTimes === 1 ? "row has" : "rows have"} an unexpected date/time format (first: ${JSON.stringify(firstBadTime)})`,
        );
    }

    if (!readings.length) {
        throw new HoboFormatError("No water level readings found");
    }

    readings.sort((a, b) => a.at.getTime() - b.at.getTime());

    return {
        serial,
        readings,
        rowCount: readings.length,
        firstAt: readings[0].at,
        lastAt: readings[readings.length - 1].at,
    };
}
