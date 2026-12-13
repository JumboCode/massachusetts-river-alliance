/***************************************************************
 *
 *                src/components/site-map/leaflet-map.tsx
 *
 *         Author: Grant and Micah
 *           Date: 11/1/2026
 *
 *        Summary: Uses Leaflet to display a map centered on Massachusetts
 *                 with a pin for each site
 *
 **************************************************************/

import { useEffect, useState } from "react";
import L from "leaflet";
import {
    MapContainer,
    Marker,
    Popup,
    TileLayer,
    useMap,
    ZoomControl,
} from "react-leaflet";
import type { Site } from "@/lib/arcgis/schemas";
import { cn } from "@/lib/utils";

const MA_CENTER: [number, number] = [42.378, -71.932];

export type SiteMapSite = Pick<Site, "id" | "name" | "latitude" | "longitude">;

export type SiteMapProps = {
    sites: SiteMapSite[];
    selectedId?: string | null;
    onSelect?: (id: string) => void;
    // Shown in a popup when a pin is clicked.
    popup?: (site: SiteMapSite) => React.ReactNode;
    // A number drawn on each pin, by site id.
    counts?: Record<string, number>;
};

// Leaflet's popup box is cleared so the content draws its own card.
const POPUP_RESET =
    "[&_.leaflet-popup-content]:m-0! [&_.leaflet-popup-content_p]:m-0 [&_.leaflet-popup-content-wrapper]:rounded-none! [&_.leaflet-popup-content-wrapper]:bg-transparent! [&_.leaflet-popup-content-wrapper]:p-0! [&_.leaflet-popup-content-wrapper]:shadow-none! [&_.leaflet-popup-tip-container]:hidden";

function pinIcon(selected: boolean, count?: number) {
    return L.divIcon({
        className: cn(
            "flex! items-center justify-center rounded-full border-3 border-foreground text-meta font-semibold",
            selected
                ? "bg-primary text-primary-foreground"
                : "bg-card text-foreground",
        ),
        html: count ? String(count) : "",
        iconSize: [32, 32],
    });
}

// Brings the selected site into view when it's off screen.
function ShowSelected({ site }: { site?: SiteMapSite }) {
    const map = useMap();
    useEffect(() => {
        if (!site) return;
        const at: [number, number] = [site.latitude, site.longitude];
        if (!map.getBounds().contains(at)) {
            map.setView(at, Math.max(map.getZoom(), 10));
        }
    }, [map, site]);
    return null;
}

export default function LeafletMap({
    sites,
    selectedId,
    onSelect,
    popup,
    counts,
}: SiteMapProps) {
    const [live, setLive] = useState(false);

    useEffect(() => {
        // eslint-disable-next-line react-hooks/set-state-in-effect -- Leaflet can't reuse a map container, so remount it after Back
        setLive(true);
        return () => {
            setLive(false);
        };
    }, []);

    if (!live) return null;

    return (
        <MapContainer
            center={MA_CENTER}
            zoom={8}
            zoomControl={false}
            className={cn("isolate size-full font-sans text-body", POPUP_RESET)}
        >
            <TileLayer
                attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
                className="grayscale"
            />
            <ZoomControl position="bottomright" />
            <ShowSelected site={sites.find((s) => s.id === selectedId)} />
            {sites.map((site) => (
                <Marker
                    key={`${site.id}:${site.id === selectedId}:${counts?.[site.id] ?? 0}`}
                    position={[site.latitude, site.longitude]}
                    icon={pinIcon(site.id === selectedId, counts?.[site.id])}
                    title={site.name}
                    eventHandlers={{ click: () => onSelect?.(site.id) }}
                >
                    {popup && (
                        <Popup closeButton={false} offset={[0, -12]}>
                            {popup(site)}
                        </Popup>
                    )}
                </Marker>
            ))}
        </MapContainer>
    );
}
