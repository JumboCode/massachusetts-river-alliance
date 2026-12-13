/***************************************************************
 *
 *                src/lib/arcgis/live.ts
 *
 *         Author: Zander
 *           Date: 12/01/2026
 *
 *        Summary: Sites and readings from the ArcGIS layers
 *                 (ARCGIS_DATA=dev or prod)
 *
 **************************************************************/

import "server-only";
import { updateFeatures } from "@esri/arcgis-rest-feature-service";
import { ApiKeyManager } from "@esri/arcgis-rest-request";
import { env } from "@/lib/env";
import type * as fake from "./fake";
import {
    queryAllFeatures,
    queryFeatures,
} from "@esri/arcgis-rest-feature-service";
import { siteFromFeature, buildWhere, readingFromAttributes } from "./fields";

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

export const createReading: typeof fake.createReading = async () =>
    notBuilt("createReading");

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
