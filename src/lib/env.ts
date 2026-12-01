/***************************************************************
 *
 *                src/lib/env.ts
 *
 *         Author: Zander
 *           Date: 12/01/2026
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
    // Encrypts the admin session cookie. Optional on a dev machine.
    SESSION_SECRET: z.string().min(32).optional(),
};

const arcgis = {
    ARCGIS_API_KEY: z.string().min(1),
    ARCGIS_SUBMISSIONS_LAYER_URL: z.url(),
    ARCGIS_SITES_LAYER_URL: z.url(),
};

const schema = z.discriminatedUnion("ARCGIS_DATA", [
    z.object({ ...shared, ARCGIS_DATA: z.literal("fake") }),
    z.object({ ...shared, ...arcgis, ARCGIS_DATA: z.literal("dev") }),
    z.object({
        ...shared,
        ...arcgis,
        SESSION_SECRET: z.string().min(32),
        ARCGIS_DATA: z.literal("prod"),
    }),
]);

const result = schema.safeParse({
    ...process.env,
    ARCGIS_DATA: process.env.ARCGIS_DATA || "fake",
    // An empty line copied from .env.example counts as not set.
    SESSION_SECRET: process.env.SESSION_SECRET || undefined,
});

if (!result.success) {
    throw new Error(
        `Invalid environment variables:\n${z.prettifyError(result.error)}`,
    );
}

export const env = result.data;
