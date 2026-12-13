/***************************************************************
 *
 *                src/app/api/admin/readings/route.ts
 *
 *         Author: Caitlyn, Grant
 *           Date: 12/06/2026
 *
 *        Summary: Admin-only route that changes the status of one
 *                 or more readings
 *
 **************************************************************/

import { z } from "zod";
import { getSession } from "@/lib/auth";
import { setStatus, STATUSES } from "@/lib/arcgis";

export async function PATCH(request: Request) {
    if (!(await getSession())?.isAdmin) {
        return Response.json({ error: "Admins only" }, { status: 401 });
    }

    const body = await request.json().catch(() => null);
    const result = z
        .object({
            ids: z.array(z.string()).min(1, "Choose at least one reading"),
            status: z.enum(STATUSES),
            rejectReason: z.string().nullish(),
        })
        .refine((b) => b.status !== "rejected" || b.rejectReason, {
            message: "Give a reason for rejecting",
            path: ["rejectReason"],
        })
        .safeParse(body);

    if (!result.success) {
        return Response.json(
            { errors: z.flattenError(result.error).fieldErrors },
            { status: 400 },
        );
    }

    const { ids, status, rejectReason } = result.data;
    await setStatus(ids, status, rejectReason ?? null);
    return Response.json({ ok: true });
}
