/***************************************************************
 *
 *                scripts/dev-data.mjs
 *
 *         Author: Zander
 *           Date: 12/01/2026
 *
 *        Summary: Lists and cleans up readings in the ArcGIS dev layer
 *
 **************************************************************/

// npm run dev-data -- list
// npm run dev-data -- clean TEST

process.loadEnvFile(".env.local");

const {
    ARCGIS_DATA,
    ARCGIS_API_KEY,
    ARCGIS_SUBMISSIONS_LAYER_URL: url,
} = process.env;

if (ARCGIS_DATA !== "dev" || !ARCGIS_API_KEY || !url) {
    fail("Set ARCGIS_DATA=dev and the ArcGIS values in .env.local first.");
}

async function call(path, params) {
    const body = new URLSearchParams({
        f: "json",
        token: ARCGIS_API_KEY,
        ...params,
    });
    const response = await fetch(`${url}/${path}`, { method: "POST", body });
    const json = await response.json();
    // Never print the request: it contains the key.
    if (json.error)
        fail(`ArcGIS error ${json.error.code}: ${json.error.message}`);
    return json;
}

function fail(message) {
    console.error(message);
    process.exit(1);
}

async function list() {
    const { features } = await call("query", {
        where: "1=1",
        outFields:
            "OBJECTID,siteId,status,gageHeightFt,observedAt,rejectReason,monitorName",
        orderByFields: "observedAt DESC",
        resultRecordCount: "50",
    });
    const ids = features.map((f) => f.attributes.OBJECTID);
    const photos = {};
    if (ids.length > 0) {
        const { attachmentGroups = [] } = await call("queryAttachments", {
            objectIds: ids.join(","),
        });
        for (const group of attachmentGroups) {
            photos[group.parentObjectId] = group.attachmentInfos.length;
        }
    }
    console.table(
        features.map(({ attributes: a }) => ({
            id: a.OBJECTID,
            site: a.siteId,
            status: a.status,
            heightFt: a.gageHeightFt,
            observed: new Date(a.observedAt).toLocaleString("en-US", {
                timeZone: "America/New_York",
            }),
            name: a.monitorName,
            photos: photos[a.OBJECTID] ?? 0,
            rejectReason: a.rejectReason ?? "",
        })),
    );
}

async function clean(prefix) {
    if (!/^[A-Za-z0-9 ]{3,}$/.test(prefix ?? "")) {
        fail("Give a name prefix of at least 3 letters or numbers, like TEST.");
    }
    const where = `monitorName LIKE '${prefix}%'`;
    const { count } = await call("query", { where, returnCountOnly: "true" });
    if (count === 0) {
        console.log(`No readings with a name starting "${prefix}".`);
        return;
    }
    await call("deleteFeatures", { where });
    console.log(
        `Deleted ${count} ${count === 1 ? "reading" : "readings"} with a name starting "${prefix}".`,
    );
}

const [command, argument] = process.argv.slice(2);
if (command === "list") await list();
else if (command === "clean") await clean(argument);
else fail("Use: npm run dev-data -- list, or npm run dev-data -- clean TEST");
