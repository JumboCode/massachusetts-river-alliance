/***************************************************************
 *
 *                src/app/api/admin/readings/[id]/route.ts
 *
 *         Author: Caitlyn, Grant
 *           Date: 12/06/2026
 *
 *        Summary: Admin-only route that corrects a reading's gage
 *                 height or observed time
 *
 **************************************************************/

import { z } from "zod";
import { getSession } from "@/lib/auth";
import { gageHeightFtSchema, updateReading } from "@/lib/arcgis";
import type { Reading } from "@/lib/arcgis";

export async function PATCH(
    request: Request,
    { params }: { params: Promise<{ id: string }> },
) {
    if (!(await getSession())?.isAdmin) {
        return Response.json({ error: "Admins only" }, { status: 401 });
    }

    const body = await request.json().catch(() => null);
    const result = z
        .strictObject({
            gageHeightFt: gageHeightFtSchema.optional(),
            observedAt: z.iso.datetime({ offset: true }).optional(),
        })
        .refine((b) => Object.keys(b).length > 0, {
            message: "Nothing to change",
        })
        .safeParse(body);

    if (!result.success) {
        const { formErrors, fieldErrors } = z.flattenError(result.error);
        return Response.json(
            { errors: formErrors.length ? { form: formErrors } : fieldErrors },
            { status: 400 },
        );
    }

    const { id } = await params;
    const changes: Partial<Pick<Reading, "gageHeightFt" | "observedAt">> = {};
    if (result.data.gageHeightFt !== undefined) {
        changes.gageHeightFt = result.data.gageHeightFt;
    }
    if (result.data.observedAt !== undefined) {
        changes.observedAt = new Date(result.data.observedAt);
    }
    await updateReading(id, changes);
    return Response.json({ ok: true });
}
