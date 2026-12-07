/***************************************************************
 *
 *        src/app/admin/_components/reject-dialog.tsx
 *
 *        Summary: Dialog that collects an admin-only reason before
 *                 rejecting one or more readings
 *
 **************************************************************/

"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

export function RejectDialog({
    count,
    saving,
    onCancel,
    onReject,
}: {
    count: number; // how many readings are being rejected
    saving: boolean; // true while a save is in progress
    onCancel: () => void; // runs when the dialog is closed
    onReject: (reason: string) => void; // runs when Reject is clicked
}) {
    // What the admin has typed so far
    const [reason, setReason] = useState("");

    return (
        <Dialog
            open
            onOpenChange={(open) => {
                // Escape, the X button and outside clicks all cancel
                if (!open) onCancel();
            }}
        >
            <DialogContent>
                <div className="flex flex-col gap-2">
                    <DialogTitle>
                        {count === 1
                            ? "Reject reading"
                            : `Reject ${count} readings`}
                    </DialogTitle>
                    <DialogDescription>
                        Leave an admin-only note.
                    </DialogDescription>
                </div>

                <div className="flex flex-col gap-2">
                    <Label htmlFor="reject-reason">Reason</Label>
                    <Textarea
                        id="reject-reason"
                        value={reason}
                        onChange={(event) => setReason(event.target.value)}
                    />
                </div>
                {/* <p>
                    Length: {reason.trim().length}, saving: {String(saving)}
                </p> */}
                <div className="flex justify-end gap-2">
                    <Button type="button" variant="outline" onClick={onCancel}>
                        Cancel
                    </Button>
                    <Button
                        type="button"
                        variant="destructive"
                        disabled={!reason.trim() || saving}
                        onClick={() => onReject(reason.trim())}
                    >
                        Reject
                    </Button>
                </div>
            </DialogContent>
        </Dialog>
    );
}
