/***************************************************************
 *
 *                src/app/_components/public-map.tsx
 *
 *         Author: Zander
 *           Date: 12/12/2026
 *
 *        Summary: Public map: hover a site for its card, click it for
 *                 the details panel (?station=)
 *
 **************************************************************/

"use client";

import { XIcon } from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ApprovedReadingsTable } from "@/components/approved-readings-table";
import { MeasurementHistoryChart } from "@/components/measurement-history-chart";
import { SiteMap } from "@/components/site-map";
import { StationSummaryPopup } from "@/components/station-summary-popup";
import { Button } from "@/components/ui/button";
import type { PublicReading, Site } from "@/lib/arcgis/schemas";

export function PublicMap({
    sites,
    readings,
}: {
    sites: Site[];
    readings: PublicReading[]; // approved, newest first
}) {
    const router = useRouter();
    const station = useSearchParams().get("station");
    const site = sites.find((s) => s.id === station);
    const readingsFor = (id: string) => readings.filter((r) => r.siteId === id);

    return (
        <div className="absolute inset-0 flex">
            <div className="flex-1">
                <SiteMap
                    sites={sites}
                    selectedId={site?.id}
                    onSelect={(id) =>
                        router.push(`/?station=${id}`, { scroll: false })
                    }
                    card={(pin) => {
                        const full = sites.find((s) => s.id === pin.id);
                        return (
                            full && (
                                <StationSummaryPopup
                                    site={full}
                                    latest={readingsFor(pin.id)[0] ?? null}
                                />
                            )
                        );
                    }}
                />
            </div>
            {site && <SitePanel site={site} readings={readingsFor(site.id)} />}
        </div>
    );
}

function SitePanel({
    site,
    readings,
}: {
    site: Site;
    readings: PublicReading[];
}) {
    const latest = readings[0];
    const meta = [site.river, site.watershed].filter(Boolean).join(" · ");

    return (
        <aside
            aria-label="Site details"
            className="flex w-110 shrink-0 flex-col gap-7.5 overflow-y-auto border-l border-border bg-card px-6 py-8"
        >
            <header className="flex items-start justify-between gap-4">
                <div className="flex flex-col gap-1.5">
                    <h2 className="font-heading text-heading">{site.name}</h2>
                    {meta && (
                        <p className="text-body text-muted-foreground">
                            {meta}
                        </p>
                    )}
                </div>
                <Button
                    asChild
                    variant="ghost"
                    size="icon-sm"
                    className="rounded-full"
                >
                    <Link href="/" aria-label="Close site details">
                        <XIcon />
                    </Link>
                </Button>
            </header>

            {latest && (
                <section className="flex flex-col gap-0.5">
                    <h3 className="text-label text-muted-foreground uppercase">
                        Latest approved reading
                    </h3>
                    <p className="font-heading text-reading tabular-nums">
                        {latest.gageHeightFt.toFixed(2)} ft
                    </p>
                </section>
            )}

            <section className="flex flex-col gap-2">
                <h3 className="font-heading text-section">
                    Measurement history
                </h3>
                <MeasurementHistoryChart readings={readings} />
            </section>

            <ApprovedReadingsTable readings={readings.slice(0, 10)} />
        </aside>
    );
}
