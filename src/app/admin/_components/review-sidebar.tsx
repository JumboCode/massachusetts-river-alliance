/***************************************************************
 *
 *        src/app/admin/_components/review-sidebar.tsx
 *
 *         Author: Tanish, Micah
 *           Date: 11/12/2026
 *
 *        Summary: Reading status sidebar with counts
 *
 **************************************************************/

import { Button } from "@/components/ui/button";
import type { Status } from "@/lib/arcgis/schemas";
import { cn } from "@/lib/utils";

export function ReviewSidebar({
    status,
    counts,
    onStatusChange,
}: {
    status: Status | "all";
    counts: Record<Status | "all", number>;
    onStatusChange: (status: Status | "all") => void;
}) {
    const statusOptions: [Status | "all", string][] = [
        ["pending", "Pending review"],
        ["approved", "Approved history"],
        ["rejected", "Rejected"],
        ["all", "All readings"],
    ];
    return (
        <nav
            aria-label="Reading status"
            className="flex flex-col gap-6 px-4 py-6"
        >
            <h2 className="text-label text-muted-foreground uppercase">
                Reading status
            </h2>
            <div className="flex flex-col gap-2">
                {statusOptions.map(([value, label]) => {
                    const active = status === value;
                    return (
                        <Button
                            key={value}
                            variant="ghost"
                            aria-current={active ? "page" : undefined}
                            className={cn(
                                "h-12 w-52.5 justify-start gap-2.5 rounded-control p-3",
                                active
                                    ? "bg-accent hover:bg-accent"
                                    : "hover:bg-accent/50",
                            )}
                            onClick={() => onStatusChange(value)}
                        >
                            <span className="w-37 truncate text-left text-body">
                                {label}
                            </span>
                            <span
                                className={cn(
                                    "w-7 text-right text-ui font-normal tabular-nums",
                                    !active && "text-muted-foreground",
                                )}
                            >
                                {counts[value]}
                            </span>
                        </Button>
                    );
                })}
            </div>
        </nav>
    );
}
