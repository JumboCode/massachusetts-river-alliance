/***************************************************************
 *
 *                src/lib/env.ts
 *
 *         Author: Zander
 *         Updated by: Micah and Vienna
 *           Date: 12/12/2026
 *
 *        Summary: Reads and checks environment variables on the server
 *
 **************************************************************/

import "server-only";
import { z } from "zod";

const shared = {
    NODE_ENV: z
        .enum(["development", "production", "test"])
        .default("development"),
};

const arcgis = {
    ARCGIS_API_KEY: z.string().min(1),
    ARCGIS_SUBMISSIONS_LAYER_URL: z.url(),
    ARCGIS_SITES_LAYER_URL: z.url(),
};

const emptyToUndefined = (value: unknown) => (value === "" ? undefined : value);

const sessionSecret = z.string().min(32);

const optionalSessionSecret = {
    SESSION_SECRET: z.preprocess(emptyToUndefined, sessionSecret.optional()),
};

const requiredSessionSecret = {
    SESSION_SECRET: z.preprocess(emptyToUndefined, sessionSecret),
};

const schema = z.discriminatedUnion("ARCGIS_DATA", [
    z.object({
        ...shared,
        ...optionalSessionSecret,
        ARCGIS_DATA: z.literal("fake"),
    }),
    z.object({
        ...shared,
        ...arcgis,
        ...optionalSessionSecret,
        ARCGIS_DATA: z.literal("dev"),
    }),
    z.object({
        ...shared,
        ...arcgis,
        ...requiredSessionSecret,
        ARCGIS_DATA: z.literal("prod"),
    }),
]);

const result = schema.safeParse({
    ...process.env,
    ARCGIS_DATA: process.env.ARCGIS_DATA || "fake",
});

if (!result.success) {
    throw new Error(
        `Invalid environment variables:\n${z.prettifyError(result.error)}`,
    );
}

export const env = result.data;
