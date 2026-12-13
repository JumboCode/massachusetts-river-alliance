/***************************************************************
 *
 *                src/app/page.tsx
 *
 *         Author: Zander
 *           Date: 10/6/2026
 *
 *      Edited by: Grant and Micah
 *           Date: 11/1/2026
 *
 *        Summary: Home page, the public map
 *
 **************************************************************/

import { Suspense } from "react";
import { getApprovedReadings, getSites } from "@/lib/arcgis";
import { PublicMap } from "./_components/public-map";

export default function Home() {
    return (
        <main className="relative flex-1">
            <Suspense>
                <PublicMapWithData />
            </Suspense>
        </main>
    );
}

async function PublicMapWithData() {
    const [sites, readings] = await Promise.all([
        getSites(),
        getApprovedReadings(),
    ]);
    return (
        <PublicMap
            sites={sites.filter((site) => site.active)}
            readings={readings}
        />
    );
}
