/***************************************************************
 *
 *                src/components/photo-upload.tsx
 *
 *         Author: Zander, Tycho, Caitlyn
 *           Date: 10/14/2026
 *      Edited by: Michele
 *           Date: 11/09/2026
 *      Edited by: Micah
 *           Date: 11/10/2026
 *      Edited by: Will
 *           Date: 12/08/2026
 *
 *        Summary: Optional picker for up to 5 photos, shrunk on the
 *                 device to JPEGs under 800 KB
 *
 **************************************************************/

import { type ChangeEvent, useEffect, useMemo, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Upload, X } from "lucide-react";
import Image from "next/image";
import { MAX_PHOTOS } from "@/lib/arcgis/schemas";

const MAX_WIDTH_PX = 1600;
const TARGET_BYTES = 800 * 1024;

// Convert small files to KB and keep larger ones in MB
function formatFileSize(bytes: number) {
    const kilobytes = bytes / 1024;
    if (kilobytes < 1024) {
        return `${Math.max(1, Math.round(kilobytes))} KB`;
    }
    return `${(kilobytes / 1024).toFixed(1)} MB`;
}

function toBlob(canvas: HTMLCanvasElement, quality: number) {
    return new Promise<Blob | null>((resolve) =>
        canvas.toBlob(resolve, "image/jpeg", quality),
    );
}

async function shrinkPhoto(file: File): Promise<File> {
    const bitmap = await createImageBitmap(file);
    try {
        const canvas = document.createElement("canvas");
        const context = canvas.getContext("2d");
        if (!context) throw new Error("No canvas");

        let scale = Math.min(1, MAX_WIDTH_PX / bitmap.width);
        let quality = 0.85;

        for (let attempt = 0; attempt < 10; attempt++) {
            canvas.width = Math.round(bitmap.width * scale);
            canvas.height = Math.round(bitmap.height * scale);
            // White first, so transparent PNGs don't turn black.
            context.fillStyle = "#fff";
            context.fillRect(0, 0, canvas.width, canvas.height);
            context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);

            const blob = await toBlob(canvas, quality);
            if (!blob) throw new Error("Couldn't encode");
            if (blob.size < TARGET_BYTES) {
                const name = file.name.replace(/\.[^.]*$/, "") + ".jpg";
                return new File([blob], name, { type: "image/jpeg" });
            }

            if (quality > 0.6) quality -= 0.1;
            else scale *= 0.8;
        }
        throw new Error("Couldn't shrink");
    } finally {
        bitmap.close();
    }
}

type PhotoUploadProps = {
    value: File[];
    onChange: (photos: File[]) => void;
    error?: string;
    onError: (message: string | null) => void;
    onPreparingChange?: (preparing: boolean) => void;
};

export function PhotoUpload({
    value,
    onChange,
    error,
    onError,
    onPreparingChange,
}: PhotoUploadProps) {
    const [preparing, setPreparing] = useState(false);
    const inputRef = useRef<HTMLInputElement>(null);

    const previewUrls = useMemo(
        () => value.map((photo) => URL.createObjectURL(photo)),
        [value],
    );
    useEffect(
        () => () => previewUrls.forEach((url) => URL.revokeObjectURL(url)),
        [previewUrls],
    );

    function setBusy(busy: boolean) {
        setPreparing(busy);
        onPreparingChange?.(busy);
    }

    async function handlePhotoChange(e: ChangeEvent<HTMLInputElement>) {
        const picked = Array.from(e.target.files ?? []);
        // Clear the input so picking the same file again still fires.
        e.target.value = "";
        if (picked.length === 0) return;

        const room = MAX_PHOTOS - value.length;
        let message: string | null =
            picked.length > room ? "You can add up to 5 photos." : null;

        setBusy(true);
        const prepared: File[] = [];
        for (const file of picked.slice(0, room)) {
            try {
                prepared.push(await shrinkPhoto(file));
            } catch {
                message ??= `We couldn't read ${file.name}. Try a JPG or PNG photo.`;
            }
        }
        setBusy(false);

        onError(message);
        onChange([...value, ...prepared]);
    }

    function handleRemove(index: number) {
        onError(null);
        onChange(value.filter((_, i) => i !== index));
    }

    const openPicker = () => inputRef.current?.click();

    return (
        <Field>
            <FieldLabel htmlFor="photos">Photos (optional)</FieldLabel>
            <Input
                ref={inputRef}
                className="hidden"
                name="photos"
                tabIndex={-1}
                type="file"
                accept="image/*"
                multiple
                onChange={handlePhotoChange}
            />

            {value.map((photo, i) => (
                <div
                    key={previewUrls[i]}
                    className="flex w-full items-center gap-3 rounded-md border border-input p-2"
                >
                    <div className="relative size-14 shrink-0 overflow-hidden rounded-md">
                        <Image
                            alt={`Preview of photo ${i + 1}`}
                            className="object-cover"
                            src={previewUrls[i]}
                            fill
                        />
                    </div>
                    <div className="flex min-w-0 flex-1 flex-col">
                        <span className="truncate text-body">{photo.name}</span>
                        <span className="text-meta text-muted-foreground">
                            {formatFileSize(photo.size)}
                        </span>
                    </div>
                    <Button
                        type="button"
                        variant="outline"
                        aria-label={`Remove photo ${i + 1}`}
                        className="border-transparent text-muted-foreground underline"
                        disabled={preparing}
                        onClick={() => handleRemove(i)}
                    >
                        <X />
                        Remove
                    </Button>
                </div>
            ))}

            {preparing ? (
                <p role="status" className="text-meta text-muted-foreground">
                    Preparing photos…
                </p>
            ) : value.length === 0 ? (
                <Button
                    id="photos"
                    type="button"
                    variant="outline"
                    aria-invalid={!!error}
                    className="h-30 w-full flex-col items-center justify-center gap-1 rounded-md"
                    onClick={openPicker}
                >
                    <Upload className="size-8.75 text-muted-foreground" />
                    <span className="text-body font-medium underline">
                        Add a photo
                    </span>
                    <span className="font-normal text-muted-foreground">
                        Up to {MAX_PHOTOS} photos
                    </span>
                </Button>
            ) : value.length < MAX_PHOTOS ? (
                <Button
                    id="photos"
                    type="button"
                    variant="outline"
                    aria-invalid={!!error}
                    className="w-full font-medium"
                    onClick={openPicker}
                >
                    <Upload />
                    Add another photo ({value.length} of {MAX_PHOTOS})
                </Button>
            ) : null}

            {error && <FieldError>{error}</FieldError>}
        </Field>
    );
}
