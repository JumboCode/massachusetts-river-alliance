/***************************************************************
 *
 *        src/app/admin/_components/status-dropdown.tsx
 *
 *         Author: Helen, Caitlyn
 *           Date: 11/17/2026
 *
 *        Summary: Status dropdown component that allows user to change
 *                 the status of a reading.
 *
 **************************************************************/

import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuRadioGroup,
    DropdownMenuRadioItem,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { badgeVariants } from "@/components/ui/badge";
import { STATUSES, type Status } from "@/lib/arcgis/schemas";
import { LABEL, VARIANT } from "@/components/status-badge";
import { ChevronDownIcon } from "lucide-react";
import { cn } from "@/lib/utils";

export function StatusDropdown({
    status,
    onChange,
    disabled,
}: {
    status: Status;
    onChange: (status: Status) => void;
    disabled?: boolean;
}) {
    return (
        <DropdownMenu>
            <DropdownMenuTrigger
                disabled={disabled}
                aria-label={`Status: ${LABEL[status]}`}
                className={cn(
                    badgeVariants({
                        variant: VARIANT[status],
                    }),
                    "w-24.25 justify-between pr-2 [&[data-state=open]>svg]:rotate-180",
                )}
            >
                {LABEL[status]}
                <ChevronDownIcon />
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" sideOffset={6} className="w-33">
                <DropdownMenuRadioGroup
                    value={status}
                    onValueChange={(value) => {
                        const nextStatus = STATUSES.find(
                            (candidate) => candidate === value,
                        );
                        if (nextStatus) onChange(nextStatus);
                    }}
                >
                    {STATUSES.map((option) => (
                        <DropdownMenuRadioItem
                            key={option}
                            value={option}
                            disabled={option === status}
                        >
                            {LABEL[option]}
                        </DropdownMenuRadioItem>
                    ))}
                </DropdownMenuRadioGroup>
            </DropdownMenuContent>
        </DropdownMenu>
    );
}
