/***************************************************************
 *
 *                src/lib/arcgis/live.ts
 *
 *         Author: Zander
 *           Date: 12/01/2026
 *         Edited by: Will
 *           Date: 12/08/2026
 *
 *        Summary: Sites and readings from the ArcGIS layers
 *                 (ARCGIS_DATA=dev or prod)
 *
 **************************************************************/

import "server-only";
import { ApiKeyManager } from "@esri/arcgis-rest-request";
import {
    addAttachment,
    addFeatures,
    deleteFeatures,
} from "@esri/arcgis-rest-feature-service";
import { env } from "@/lib/env";
import type * as fake from "./fake";
import { attributesForNewReading, readingFromAttributes } from "./fields";

// Use fields.ts to convert what ArcGIS returns.

export function arcgisConfig() {
    if (env.ARCGIS_DATA === "fake") {
        throw new Error("live.ts is only used with ARCGIS_DATA=dev or prod");
    }
    return {
        authentication: ApiKeyManager.fromKey(env.ARCGIS_API_KEY),
        submissionsUrl: env.ARCGIS_SUBMISSIONS_LAYER_URL,
        sitesUrl: env.ARCGIS_SITES_LAYER_URL,
    };
}

function notBuilt(name: string): never {
    throw new Error(
        `${name}() isn't built for the ArcGIS layers yet. Set ARCGIS_DATA=fake to use the sample data.`,
    );
}

export const getSites: typeof fake.getSites = async () => notBuilt("getSites");

export const getReadings: typeof fake.getReadings = async () =>
    notBuilt("getReadings");

export const getReading: typeof fake.getReading = async () =>
    notBuilt("getReading");

export const createReading: typeof fake.createReading = async (
    input,
    photos,
) => {
    const { authentication, submissionsUrl } = arcgisConfig();

    const site = (await getSites()).find((s) => s.id === input.siteId);
    if (!site) throw new Error("createReading: unknown site");

    const attributes = attributesForNewReading(input);

    const added = await addFeatures({
        url: submissionsUrl,
        authentication,
        features: [
            {
                attributes,
                geometry: {
                    x: site.longitude,
                    y: site.latitude,
                    spatialReference: { wkid: 4326 },
                },
            },
        ],
    })
        .then((response) => response.addResults[0])
        .catch(() => null);

    if (!added?.success) {
        throw new Error("createReading: couldn't add the reading");
    }
    const objectId = added.objectId;

    for (const photo of photos) {
        const attached = await addAttachment({
            url: submissionsUrl,
            authentication,
            featureId: objectId,
            attachment: photo,
        })
            .then((response) => response.addAttachmentResult.success)
            .catch(() => false);

        if (!attached) {
            await deleteFeatures({
                url: submissionsUrl,
                authentication,
                objectIds: [objectId],
            }).catch(() => undefined);
            throw new Error("createReading: couldn't add a photo");
        }
    }

    return readingFromAttributes({ ...attributes, OBJECTID: objectId });
};

export const setStatus: typeof fake.setStatus = async () =>
    notBuilt("setStatus");

export const updateReading: typeof fake.updateReading = async () =>
    notBuilt("updateReading");
