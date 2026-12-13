/***************************************************************
 *
 *        src/app/admin/_components/review-filters.tsx
 *
 *         Author: Tycho, Michele
 *           Date: 11/17/2026
 *
 *        Summary: Location, date and sort filters for the review list
 *
 **************************************************************/

"use client";
import { NativeSelect } from "@/components/ui/native-select";
import type { Site } from "@/lib/arcgis/schemas";
import type { Filters } from "./review-page";

type Props = {
    sites: Site[];
    filters: Filters;
    onChange: (filters: Filters) => void;
};

export function ReviewFilters({ sites, filters, onChange }: Props) {
    return (
        <div className="flex min-w-0 flex-1 justify-end gap-2">
            <NativeSelect
                aria-label="Location"
                className="min-w-0 shrink"
                value={filters.siteId}
                onChange={(e) =>
                    onChange({ ...filters, siteId: e.target.value })
                }
            >
                <option value="all">All locations</option>
                {sites.map((site) => (
                    <option key={site.id} value={site.id}>
                        {site.name}
                    </option>
                ))}
            </NativeSelect>
            <NativeSelect
                aria-label="Date"
                className="shrink-0"
                value={filters.date}
                onChange={(e) =>
                    onChange({
                        ...filters,
                        date: e.target.value as Filters["date"],
                    })
                }
            >
                <option value="today">Today</option>
                <option value="week">This week</option>
                <option value="month">This month</option>
                <option value="all">All time</option>
            </NativeSelect>
            <NativeSelect
                aria-label="Sort"
                className="shrink-0"
                value={filters.sort}
                onChange={(e) =>
                    onChange({
                        ...filters,
                        sort: e.target.value as Filters["sort"],
                    })
                }
            >
                <option value="newest">Newest first</option>
                <option value="oldest">Oldest first</option>
            </NativeSelect>
        </div>
    );
}
