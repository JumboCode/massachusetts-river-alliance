/***************************************************************
 *
 *                src/lib/hobo.test.ts
 *
 *         Author: Tycho, Tanish
 *           Date: 12/4/2026
 *
 *        Summary: Checks HOBO exports against sample expectations
 *
 **************************************************************/

import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { expect, it } from "vitest";
import expected from "../../sample-data/logger-files/edge-cases/expected.json";
import { parseHoboExport } from "./hobo";

const directory = "sample-data/logger-files/edge-cases";

it.each(Object.entries(expected))("%s", (name, want) => {
    const text = readFileSync(path.join(directory, name), "utf8");

    if ("error" in want) {
        expect(() => parseHoboExport(text)).toThrow(want.error);
    } else {
        const result = parseHoboExport(text);

        expect({
            serial: result.serial,
            rowCount: result.rowCount,
            first: result.firstAt.toISOString(),
            last: result.lastAt.toISOString(),
        }).toEqual(want);
    }
});

it("has an expectation for every CSV", () => {
    const files = readdirSync(directory).filter((name) =>
        name.endsWith(".csv"),
    );
    expect(files.sort()).toEqual(Object.keys(expected).sort());
});
