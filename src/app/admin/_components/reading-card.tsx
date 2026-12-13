/***************************************************************
 *
 *        src/app/admin/_components/reading-card.tsx
 *
 *         Author: Zander, Aray, Will, Grant, Bethiah, Vienna
 *           Date: 11/14/2026
 *
 *        Summary: One reading in the review list, with its details
 *                 when expanded
 *
 **************************************************************/

import { Checkbox } from "@/components/ui/checkbox";
import type { Reading, Status } from "@/lib/arcgis/schemas";
import { SITES } from "@/lib/sites";
import { formatMassTime } from "@/lib/time";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { ReadingDetails } from "./reading-details";
import { StatusDropdown } from "./status-dropdown";

const STATUS_LABELS: Record<Status, string> = {
    pending: "Pending review",
    approved: "Approved",
    rejected: "Rejected",
};

export function ReadingCard({
    reading,
    expanded,
    onToggleExpand,
    checked,
    onCheckedChange,
    onStatusChange,
}: {
    reading: Reading;
    expanded: boolean;
    onToggleExpand: () => void;
    checked: boolean;
    onCheckedChange: (checked: boolean) => void;
    onStatusChange: (status: Status) => void;
}) {
    const siteName =
        SITES.find((s) => s.id === reading.siteId)?.name ?? reading.siteId;
    const detailsId = `reading-details-${reading.id}`;
    return (
        <div
            className={cn(
                "flex flex-col border-b",
                checked || expanded ? "border-transparent" : "border-border",
            )}
        >
            <div
                onClick={(event) => {
                    // Clicking the row selects it; only the arrow shows details.
                    // Buttons and menu items handle their own clicks.
                    const target = event.target as Element;
                    if (target.closest("button, [role^='menuitem']")) return;
                    onCheckedChange(!checked);
                }}
                className={cn(
                    "flex h-18 cursor-pointer items-center gap-3 py-3 pr-3.5 pl-6",
                    checked ? "rounded-xl bg-accent" : "bg-card",
                )}
            >
                <Checkbox
                    checked={checked}
                    onCheckedChange={onCheckedChange}
                    aria-label={`Select reading: ${siteName}, ${reading.gageHeightFt.toFixed(2)} ft`}
                />
                <div className="flex flex-col">
                    <span className="text-body font-medium text-foreground">
                        {siteName}
                    </span>
                    <span className="text-meta text-muted-foreground">
                        {formatMassTime(reading.observedAt)}
                        {" | "}
                        {STATUS_LABELS[reading.status]}
                    </span>
                </div>

                <div className="ml-auto flex items-center gap-3">
                    <span className="text-body font-medium text-foreground">
                        {reading.gageHeightFt.toFixed(2)} ft
                    </span>
                    <StatusDropdown
                        status={reading.status}
                        onChange={onStatusChange}
                    />
                    <Button
                        type="button"
                        variant="ghost"
                        size="icon-sm"
                        aria-label="Show details"
                        aria-expanded={expanded}
                        aria-controls={detailsId}
                        onClick={onToggleExpand}
                        className="text-muted-foreground hover:bg-transparent hover:text-foreground aria-expanded:bg-transparent"
                    >
                        <ChevronDown
                            className={cn(
                                "transition-transform",
                                expanded && "rotate-180",
                            )}
                        />
                    </Button>
                </div>
            </div>
            {expanded && <ReadingDetails id={detailsId} reading={reading} />}
        </div>
    );
}
