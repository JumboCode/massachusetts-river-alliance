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
import { env } from "@/lib/env";
import type * as fake from "./fake";
import {
    addAttachment,
    addFeatures,
    deleteFeatures,
    queryAllFeatures,
    queryFeatures,
    updateFeatures,
} from "@esri/arcgis-rest-feature-service";
import {
    attributesForNewReading,
    buildWhere,
    readingFromAttributes,
    siteFromFeature,
} from "./fields";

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

// Saves changes to existing rows. All of them save, or none do.
async function updateSubmissions(
    features: { attributes: Record<string, string | number | null> }[],
) {
    const { authentication, submissionsUrl } = arcgisConfig();
    const { updateResults } = await updateFeatures({
        url: submissionsUrl,
        authentication,
        features,
        rollbackOnFailure: true,
    });
    if (updateResults.some((result) => !result.success)) {
        throw new Error("ArcGIS couldn't save the changes");
    }
}

export const getSites: typeof fake.getSites = async () => {
    const { authentication, sitesUrl } = arcgisConfig();

    const result = await queryAllFeatures({
        url: sitesUrl,
        authentication,
        where: "1=1",
        orderByFields: "name",
        outSR: { wkid: 4326 },
        returnGeometry: true,
    });

    return result.features.map(siteFromFeature);
};

export const getReadings: typeof fake.getReadings = async (filters = {}) => {
    const { authentication, submissionsUrl } = arcgisConfig();

    const result = await queryAllFeatures({
        url: submissionsUrl,
        authentication,
        where: buildWhere(filters),
        orderByFields: "observedAt DESC, OBJECTID DESC",
        returnGeometry: false,
    });

    return result.features.map((feature) =>
        readingFromAttributes(feature.attributes),
    );
};

export const getReading: typeof fake.getReading = async (id) => {
    if (!/^\d+$/.test(id)) {
        return null;
    }

    const { authentication, submissionsUrl } = arcgisConfig();

    const result = await queryFeatures({
        url: submissionsUrl,
        authentication,
        objectIds: [Number(id)],
        returnGeometry: false,
    });

    if (!("features" in result)) {
        return null;
    }

    const feature = result.features[0];
    if (feature === undefined) {
        return null;
    }
    return readingFromAttributes(feature.attributes);
};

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

export const setStatus: typeof fake.setStatus = async (
    ids,
    status,
    rejectReason = null,
) => {
    const reviewedAt = status === "pending" ? null : Date.now();
    await updateSubmissions(
        ids.map((id) => ({
            attributes: {
                OBJECTID: Number(id),
                status,
                rejectReason: status === "rejected" ? rejectReason : null,
                reviewedAt,
            },
        })),
    );
};

export const updateReading: typeof fake.updateReading = async (id, changes) => {
    const { gageHeightFt, observedAt } = changes;
    await updateSubmissions([
        {
            attributes: {
                OBJECTID: Number(id),
                ...(gageHeightFt !== undefined && { gageHeightFt }),
                ...(observedAt && { observedAt: observedAt.getTime() }),
            },
        },
    ]);
};
