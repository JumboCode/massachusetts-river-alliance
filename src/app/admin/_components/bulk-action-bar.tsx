/***************************************************************
 *
 *        src/app/admin/_components/bulk-action-bar.tsx
 *
 *         Author: Grant, Will
 *           Date: 11/15/2026
 *
 *        Summary: Component for the bulk action bar that
 *                 features X, approve, and reject buttons. Rejected
 *                 readings get a delete button instead of reject
 *
 **************************************************************/
"use client";
import { Button } from "@/components/ui/button";
import {
    Dialog,
    DialogClose,
    DialogContent,
    DialogDescription,
    DialogTitle,
    DialogTrigger,
} from "@/components/ui/dialog";
import { X } from "lucide-react";

export function BulkActionBar({
    count,
    onApprove,
    onReject,
    onDelete,
    onClear,
    canApprove,
    canReject,
}: {
    count: number;
    canApprove: boolean;
    canReject: boolean;
    onApprove: () => void;
    onReject: () => void;
    /** When set, a delete button that asks for confirmation replaces reject. */
    onDelete?: () => void;
    onClear: () => void;
}) {
    return (
        <div className="sticky bottom-0 flex shrink-0 items-center justify-between rounded-xl bg-warning p-2">
            <div className="flex items-center gap-2.5">
                <Button
                    onClick={onClear}
                    size="icon-sm"
                    aria-label="Clear selection"
                    className="size-7 rounded-full border-background bg-background text-foreground hover:bg-background"
                >
                    <X className="size-4" strokeWidth={2.625} />
                </Button>

                <p className="text-ui text-foreground">{count} selected</p>
            </div>
            <div className="flex gap-2.5">
                <Button
                    onClick={onApprove}
                    disabled={!canApprove}
                    variant="approve"
                    className="h-7.5 w-27.5 text-body font-medium disabled:border-muted disabled:bg-muted disabled:text-muted-foreground disabled:opacity-100"
                >
                    Approve
                </Button>

                {onDelete ? (
                    <DeleteButton count={count} onDelete={onDelete} />
                ) : (
                    <Button
                        onClick={onReject}
                        disabled={!canReject}
                        variant="destructive"
                        className="h-7.5 w-27.5 text-body font-medium disabled:border-muted disabled:bg-muted disabled:text-muted-foreground disabled:opacity-100"
                    >
                        Reject
                    </Button>
                )}
            </div>
        </div>
    );
}

function DeleteButton({
    count,
    onDelete,
}: {
    count: number;
    onDelete: () => void;
}) {
    const readings = count === 1 ? "reading" : "readings";
    return (
        <Dialog>
            <DialogTrigger asChild>
                <Button className="h-7.5 w-27.5 border-muted-foreground bg-muted-foreground text-body font-medium text-primary-foreground hover:border-muted-foreground/90 hover:bg-muted-foreground/90">
                    Delete
                </Button>
            </DialogTrigger>
            <DialogContent showCloseButton={false}>
                <DialogTitle>
                    Delete {count} {readings}?
                </DialogTitle>
                <DialogDescription>
                    Are you sure you want to delete the selected {readings}?
                </DialogDescription>
                <div className="flex justify-end gap-2.5">
                    <DialogClose asChild>
                        <Button variant="outline">No, keep</Button>
                    </DialogClose>
                    <Button variant="destructive" onClick={onDelete}>
                        Yes, delete
                    </Button>
                </div>
            </DialogContent>
        </Dialog>
    );
}
