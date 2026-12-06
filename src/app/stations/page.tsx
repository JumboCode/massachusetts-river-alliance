/***************************************************************
 *
 *                src/app/stations/page.tsx
 *
 *         Author: Helen and Tanish
 *           Date: 10/20/2026
 *
 *        Summary: Test page showing the station summary popup
 *
 **************************************************************/
import { getSites } from "@/lib/arcgis";
import {
    StationSummaryPopup,
    type LatestReading,
} from "@/components/station-summary-popup";

const LATEST: LatestReading = {
    id: "r1",
    gageHeightFt: 2.4,
    observedAt: new Date("2026-09-21T14:30:00Z"),
};

export default async function StationsPage() {
    const sites = await getSites();
    const site = sites[0];

    return (
        <main>
            <StationSummaryPopup site={site} latest={LATEST} />
            <StationSummaryPopup site={site} latest={null} />
        </main>
    );
}
