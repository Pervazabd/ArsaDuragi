// Link previews (WhatsApp, Facebook, Telegram, X...): their bots do not run JavaScript, so a listing page
// must already carry its own title, description and photo in the HTML. The function in
// functions/properties/[slug].js fetches the listing and passes it here.

const SITE_NAME = "Arsa Durağı";
const DESCRIPTION_MAX = 180;

export function escapeHtml(value) {
    return String(value ?? "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#39;");
}

function shorten(text, max) {
    const clean = String(text ?? "").replace(/\s+/g, " ").trim();
    return clean.length <= max ? clean : `${clean.slice(0, max - 1).trimEnd()}…`;
}

function grouped(number) {
    const value = Number(number);
    return Number.isFinite(value) ? new Intl.NumberFormat("tr-TR").format(value) : "";
}

/** Title, description, image and canonical URL of a listing as they should appear in a link preview. */
export function listingMeta(listing, pageUrl) {
    const url = new URL(pageUrl);
    const facts = [
        listing.price != null ? `${grouped(listing.price)} AZN` : "",
        listing.area != null ? `${grouped(listing.area)} m²` : "",
        listing.district || listing.city || "",
    ].filter(Boolean).join(" · ");

    const photo = listing.images?.[0]?.url || listing.image || "";
    return {
        title: `${listing.title} — ${SITE_NAME}`,
        description: shorten([facts, listing.description].filter(Boolean).join(". "), DESCRIPTION_MAX),
        image: photo ? new URL(photo, url.origin).href : "",
        url: `${url.origin}${url.pathname}`,
    };
}

/**
 * Puts the listing's tags into the page: replaces <title>, removes the site-wide defaults
 * (marked data-default-meta in index.html) and adds Open Graph / Twitter tags before </head>.
 */
export function injectListingMeta(html, listing, pageUrl) {
    const meta = listingMeta(listing, pageUrl);
    const tags = [
        ["property", "og:type", "website"],
        ["property", "og:site_name", SITE_NAME],
        ["property", "og:title", meta.title],
        ["property", "og:description", meta.description],
        ["property", "og:url", meta.url],
        ["property", "og:image", meta.image],
        ["name", "twitter:card", meta.image ? "summary_large_image" : "summary"],
        ["name", "twitter:title", meta.title],
        ["name", "twitter:description", meta.description],
        ["name", "twitter:image", meta.image],
        ["name", "description", meta.description],
    ]
        .filter(([, , content]) => content)
        .map(([attribute, key, content]) => `<meta ${attribute}="${key}" content="${escapeHtml(content)}" />`)
        .join("\n    ");

    return html
        .replace(/<meta\b[^>]*\bdata-default-meta\b[^>]*>\s*/gi, "")
        .replace(/<title>[\s\S]*?<\/title>/i, `<title>${escapeHtml(meta.title)}</title>`)
        .replace(/<\/head>/i, `    ${tags}\n    <link rel="canonical" href="${escapeHtml(meta.url)}" />\n  </head>`);
}
