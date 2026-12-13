/***************************************************************
 *
 *        src/app/admin/_components/review-page.tsx
 *
 *         Author: Zander, Aray, Will, Grant, Tanish, Micah
 *           Date: 11/10/2026
 *
 *        Summary: Review page layout and state: status tab, filters,
 *                 expanded row and selection
 *
 **************************************************************/

"use client";

// The Sprint 6 tickets use the state and handlers below. Remove this once
// they've all merged.
/* eslint-disable @typescript-eslint/no-unused-vars -- Slots for tickets in progress. */

import { useState } from "react";
import type { Reading, Site, Status } from "@/lib/arcgis/schemas";
import { ReadingCard } from "./reading-card";
import { ReviewSidebar } from "./review-sidebar";
import { Checkbox } from "@/components/ui/checkbox";
import { BulkActionBar } from "./bulk-action-bar";
import { Label } from "@/components/ui/label";
import { RejectDialog } from "./reject-dialog";

export type Filters = {
    siteId: string;
    date: "today" | "week" | "month" | "all";
    sort: "newest" | "oldest";
};

export const DEFAULT_FILTERS: Filters = {
    siteId: "all",
    date: "all",
    sort: "newest",
};

export function ReviewPage({
    readings: initialReadings,
    sites,
    now,
}: {
    readings: Reading[];
    sites: Site[];
    now: Date;
}) {
    const [readings, setReadings] = useState(initialReadings);
    const [status, setStatus] = useState<Status | "all">("pending");
    const [filters, setFilters] = useState(DEFAULT_FILTERS);
    const [expandedId, setExpandedId] = useState<string | null>(null);
    const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
    const [saving, setSaving] = useState(false);
    const [saveError, setSaveError] = useState<string | null>(null);
    const [rejectIds, setRejectIds] = useState<string[] | null>(null);
    const counts = {
        pending: readings.filter((reading) => reading.status === "pending")
            .length,
        approved: readings.filter((reading) => reading.status === "approved")
            .length,
        rejected: readings.filter((reading) => reading.status === "rejected")
            .length,
        all: readings.length,
    };

    async function updateStatus(
        ids: string[],
        next: Status,
        rejectReason: string | null = null,
    ) {
        if (saving) return;

        const previous = readings;
        setSaving(true);
        setSaveError(null);

        setReadings((prev) =>
            prev.map((r) => (ids.includes(r.id) ? { ...r, status: next } : r)),
        );

        try {
            const response = await fetch("/api/admin/readings", {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ ids, status: next, rejectReason }),
            });
        } catch (error) {}
    }

    // Rejecting needs a reason first, so open the dialog instead of saving
    function requestStatus(ids: string[], next: Status) {
        if (next === "rejected") {
            setRejectIds(ids);
        } else {
            updateStatus(ids, next);
        }
    }

    function confirmReject(reason: string) {
        if (!rejectIds) return;
        updateStatus(rejectIds, "rejected", reason);
        setSelectedIds(
            (prev) =>
                new Set([...prev].filter((id) => !rejectIds.includes(id))),
        );
        setRejectIds(null);
    }

    // Side effects of switching tabs or filters go in these handlers, not in
    // a useEffect.
    function changeTab(next: Status | "all") {
        setStatus(next);
        setSelectedIds(new Set());
    }

    function changeFilters(next: Filters) {
        setFilters(next);
        setSelectedIds(new Set());
    }

    const visible = readings.filter(
        (r) => status === "all" || r.status === status,
    );
    const checked = visible.filter((r) => selectedIds.has(r.id));

    const siteNameFor = (siteId: string) =>
        sites.find((s) => s.id === siteId)?.name ?? siteId;

    return (
        <main className="flex min-h-0 flex-1">
            {/* Sidebar */}
            <aside className="w-60.5 shrink-0 bg-muted">
                <ReviewSidebar
                    status={status}
                    counts={counts}
                    onStatusChange={changeTab}
                />
            </aside>

            <section className="flex w-150.75 shrink-0 flex-col bg-muted pr-2 pb-3">
                {/* Select all and filters */}
                <div className="flex h-15.5 shrink-0 items-center justify-between pl-7.5">
                    <div className="flex items-center gap-2.5">
                        <Checkbox
                            checked={
                                visible.length > 0 &&
                                visible.every((r) => selectedIds.has(r.id))
                                    ? true
                                    : visible.some((r) => selectedIds.has(r.id))
                                      ? "indeterminate"
                                      : false
                            }
                            onCheckedChange={(isChecked) => {
                                setSelectedIds((prevIds) => {
                                    const newIds = new Set(prevIds);

                                    visible.forEach((r) => {
                                        if (isChecked) {
                                            newIds.add(r.id);
                                        } else {
                                            newIds.delete(r.id);
                                        }
                                    });

                                    return newIds;
                                });
                            }}
                            id="select-all"
                        />
                        <Label
                            htmlFor="select-all"
                            className="text-ui font-normal text-muted-foreground"
                        >
                            Select all
                        </Label>
                    </div>
                </div>

                {/* Readings card */}
                <div className="flex min-h-0 flex-1 flex-col rounded-xl bg-card p-1.5">
                    <ul className="flex flex-1 flex-col overflow-y-auto">
                        {visible.map((reading) => (
                            <li key={reading.id}>
                                <ReadingCard
                                    reading={reading}
                                    siteName={siteNameFor(reading.siteId)}
                                    saving={saving}
                                    expanded={expandedId === reading.id}
                                    onToggleExpand={() =>
                                        setExpandedId(
                                            expandedId === reading.id
                                                ? null
                                                : reading.id,
                                        )
                                    }
                                    checked={selectedIds.has(reading.id)}
                                    onCheckedChange={() => {
                                        if (selectedIds.has(reading.id)) {
                                            setSelectedIds((prevIds) => {
                                                const newIds = new Set(prevIds);
                                                newIds.delete(reading.id);
                                                return newIds;
                                            });
                                        } else {
                                            setSelectedIds((prevIds) => {
                                                const newIds = new Set(prevIds);
                                                newIds.add(reading.id);
                                                return newIds;
                                            });
                                        }
                                    }}
                                    onStatusChange={(next) =>
                                        requestStatus([reading.id], next)
                                    }
                                />
                            </li>
                        ))}
                        {saveError && (
                            <p role="alert" className="text-destructive">
                                {saveError}
                            </p>
                        )}
                    </ul>

                    {/* Bulk action bar */}
                    {checked.length > 0 && (
                        <BulkActionBar
                            count={checked.length}
                            onClear={() => setSelectedIds(new Set())}
                            onApprove={() => {
                                updateStatus(
                                    checked.map((r) => r.id),
                                    "approved",
                                );
                                setSelectedIds(new Set());
                            }}
                            onReject={() =>
                                setRejectIds(checked.map((r) => r.id))
                            }
                        />
                    )}
                </div>
            </section>

            {/* Map */}
            <section className="flex-1"></section>
            {rejectIds && (
                <RejectDialog
                    count={rejectIds.length}
                    saving={saving}
                    onCancel={() => setRejectIds(null)}
                    onReject={confirmReject}
                />
            )}
        </main>
    );
}
/* eslint-enable @typescript-eslint/no-unused-vars -- End of the slots. */
