/***************************************************************
 *
 *                src/components/site-map/index.tsx
 *
 *         Author: Grant and Micah
 *           Date: 11/1/2026
 *
 *        Summary: Dynamically loads a Leaflet map component
 *
 **************************************************************/

"use client";
import dynamic from "next/dynamic";

export type { SiteMapProps, SiteMapSite } from "./leaflet-map";

// Leaflet needs window, so the map only loads in the browser.
export const SiteMap = dynamic(() => import("./leaflet-map"), {
    ssr: false,
    loading: () => <p className="text-center">Loading map...</p>,
});
