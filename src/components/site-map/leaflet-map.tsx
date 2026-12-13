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

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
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
    // A card shown while hovering a pin (devices that can hover only).
    card?: (site: SiteMapSite) => React.ReactNode;
    // A number drawn on each pin, by site id.
    counts?: Record<string, number>;
};

// Leaflet's popup box is cleared so the content draws its own card.
const POPUP_RESET =
    "[&_.leaflet-popup-content]:m-0! [&_.leaflet-popup-content_p]:m-0 [&_.leaflet-popup-content-wrapper]:rounded-none! [&_.leaflet-popup-content-wrapper]:bg-transparent! [&_.leaflet-popup-content-wrapper]:p-0! [&_.leaflet-popup-content-wrapper]:shadow-none! [&_.leaflet-popup-tip-container]:hidden";

// Figma Map/Station Marker, 32px. Default: white with a 3px navy ring.
// Selected: primary with a 4px white ring and a 10px navy core. Not in the
// Figma: the admin count (replaces the core) and hover, which darkens the
// white center. Cached so a re-render keeps the same element (and its
// hover).
const icons = new Map<string, L.DivIcon>();
function pinIcon(selected: boolean, count?: number) {
    const key = `${selected}:${count ?? ""}`;
    let icon = icons.get(key);
    if (!icon) {
        icon = L.divIcon({
            className: cn(
                "flex! items-center justify-center rounded-full text-meta font-semibold text-heading-foreground",
                selected
                    ? "border-4 border-card bg-primary"
                    : "border-3 border-heading-foreground bg-card hover:bg-muted",
            ),
            html: count
                ? String(count)
                : selected
                  ? '<span class="size-2.5 rounded-full bg-heading-foreground"></span>'
                  : "",
            iconSize: [32, 32],
        });
        icons.set(key, icon);
    }
    return icon;
}

const PIN_RADIUS = 16; // the 32px pin

type Point = [number, number];
// Which side of the line a→b the point p is on.
const side = (p: Point, a: Point, b: Point) =>
    (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]);
function inTriangle(p: Point, a: Point, b: Point, c: Point) {
    const [d1, d2, d3] = [side(p, a, b), side(p, b, c), side(p, c, a)];
    return !((d1 < 0 || d2 < 0 || d3 < 0) && (d1 > 0 || d2 > 0 || d3 > 0));
}

// The hover card stays open while the pointer is on the pin, on the card,
// or in the triangle from the pin to the card's two nearest corners, so it
// survives the trip from one to the other. Anywhere else closes it.
function HoverCard({
    site,
    onClose,
    children,
}: {
    site: SiteMapSite;
    onClose: () => void;
    children: React.ReactNode;
}) {
    const map = useMap();
    const cardRef = useRef<HTMLDivElement>(null);
    // react-leaflet closes and reopens a popup whenever its position is a
    // new array, which made the card blink on every re-render.
    const position = useMemo<[number, number]>(
        () => [site.latitude, site.longitude],
        [site.latitude, site.longitude],
    );

    useEffect(() => {
        const latLng = L.latLng(site.latitude, site.longitude);
        function track(e: PointerEvent) {
            const r = cardRef.current?.getBoundingClientRect();
            if (!r) return;
            const box = map.getContainer().getBoundingClientRect();
            const pin = map.latLngToContainerPoint(latLng);
            const a: Point = [box.left + pin.x, box.top + pin.y];
            const p: Point = [e.clientX, e.clientY];
            const distance = (q: Point) => Math.hypot(q[0] - a[0], q[1] - a[1]);
            const [b, c] = (
                [
                    [r.left, r.top],
                    [r.right, r.top],
                    [r.left, r.bottom],
                    [r.right, r.bottom],
                ] as Point[]
            ).sort((m, n) => distance(m) - distance(n));
            const onPin = distance(p) <= PIN_RADIUS;
            const onCard =
                p[0] >= r.left &&
                p[0] <= r.right &&
                p[1] >= r.top &&
                p[1] <= r.bottom;
            if (!onPin && !onCard && !inTriangle(p, a, b, c)) onClose();
        }
        const root = document.documentElement;
        document.addEventListener("pointermove", track);
        root.addEventListener("pointerleave", onClose);
        return () => {
            document.removeEventListener("pointermove", track);
            root.removeEventListener("pointerleave", onClose);
        };
    }, [map, site, onClose]);

    return (
        <Popup
            position={position}
            closeButton={false}
            // Leaflet closes popups on any map click, a pin's included. The
            // card closes by the pointer leaving instead.
            closeOnClick={false}
            autoPan={false}
            offset={[0, -12]}
        >
            <div ref={cardRef}>{children}</div>
        </Popup>
    );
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
    card,
    counts,
}: SiteMapProps) {
    const [live, setLive] = useState(false);
    const [hoverId, setHoverId] = useState<string | null>(null);
    const closeCard = useCallback(() => setHoverId(null), []);
    const hovered = card && sites.find((s) => s.id === hoverId);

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
                    key={`${site.id}:${counts?.[site.id] ?? 0}`}
                    position={[site.latitude, site.longitude]}
                    icon={pinIcon(site.id === selectedId, counts?.[site.id])}
                    eventHandlers={{
                        // A name without title, whose browser tooltip
                        // would double the hover card.
                        add: (e) =>
                            (e.target as L.Marker)
                                .getElement()
                                ?.setAttribute("aria-label", site.name),
                        click: () => onSelect?.(site.id),
                        mouseover: () => {
                            if (window.matchMedia("(hover: hover)").matches) {
                                setHoverId(site.id);
                            }
                        },
                    }}
                />
            ))}
            {hovered && card && (
                <HoverCard key={hovered.id} site={hovered} onClose={closeCard}>
                    {card(hovered)}
                </HoverCard>
            )}
        </MapContainer>
    );
}
