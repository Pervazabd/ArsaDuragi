import { injectListingMeta } from "../_meta.js";

// /properties/<slug>: the normal single-page app, plus the listing's own title, description and photo in the
// HTML, so a link shared on WhatsApp / Facebook shows the listing instead of the site's generic preview.
// Anything going wrong simply serves the unchanged page.
export async function onRequestGet(context) {
    const page = await context.next();
    const { env, params, request } = context;

    if (!env.API_ORIGIN || !(page.headers.get("content-type") || "").includes("text/html")) {
        return page;
    }

    try {
        const api = await fetch(new URL(`/api/properties/${encodeURIComponent(params.slug)}`, env.API_ORIGIN), {
            headers: { Accept: "application/json" },
            signal: AbortSignal.timeout(4000), // a slow API must not hold the page
        });
        if (!api.ok) return page;

        const listing = (await api.json())?.data;
        if (!listing?.title) return page;

        const html = injectListingMeta(await page.clone().text(), listing, request.url);
        const headers = new Headers(page.headers);
        headers.delete("content-length");
        headers.delete("etag");
        return new Response(html, { status: page.status, headers });
    } catch {
        return page;
    }
}
