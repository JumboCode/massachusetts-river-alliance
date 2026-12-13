/***************************************************************
 *
 *                src/lib/safe-next.ts
 *
 *         Author: Vienna and Micah
 *           Date: 12/12/2026
 *
 *        Summary: Redirects to admin page by default.
 *
 **************************************************************/

const FALLBACK = "/admin";

export function safeNext(value: unknown): string {
    if (typeof value !== "string" || !value.startsWith("/")) return FALLBACK;
    try {
        const url = new URL(value, "http://local.invalid");
        if (url.origin !== "http://local.invalid") return FALLBACK;
        return url.pathname + url.search + url.hash;
    } catch {
        return FALLBACK;
    }
}
