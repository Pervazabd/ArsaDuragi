import { afterEach, describe, expect, it, vi } from "vitest";
import { injectListingMeta, listingMeta } from "../../functions/_meta.js";
import { onRequestGet } from "../../functions/properties/[slug].js";

const page = `<!doctype html><html><head>
    <meta name="description" content="Generic" data-default-meta />
    <meta property="og:title" content="Generic" data-default-meta />
    <title>Arsa Durağı</title>
  </head><body><div id="root"></div></body></html>`;

const listing = {
    title: 'Merdakan "dəniz" arsası',
    price: 180000,
    area: 600,
    district: "Merdakan",
    description: "Düz, yola cepheli arsa.",
    images: [{ url: "/uploads/properties/1/a.jpg" }],
};

describe("listing link preview", () => {
    afterEach(() => vi.unstubAllGlobals());

    it("builds title, description, absolute image and clean URL", () => {
        const meta = listingMeta(listing, "https://arsaduragi.pages.dev/properties/merdakan-1?ref=wa");
        expect(meta.title).toBe('Merdakan "dəniz" arsası — Arsa Durağı');
        expect(meta.description).toBe("180.000 AZN · 600 m² · Merdakan. Düz, yola cepheli arsa.");
        expect(meta.image).toBe("https://arsaduragi.pages.dev/uploads/properties/1/a.jpg");
        expect(meta.url).toBe("https://arsaduragi.pages.dev/properties/merdakan-1");
    });

    it("replaces the generic tags and escapes the text", () => {
        const html = injectListingMeta(page, listing, "https://arsaduragi.pages.dev/properties/merdakan-1");
        expect(html).not.toContain("Generic");
        expect(html).toContain('<meta property="og:title" content="Merdakan &quot;dəniz&quot; arsası — Arsa Durağı" />');
        expect(html).toContain('<meta property="og:image" content="https://arsaduragi.pages.dev/uploads/properties/1/a.jpg" />');
        expect(html).toContain("<title>Merdakan &quot;dəniz&quot; arsası — Arsa Durağı</title>");
        expect(html.indexOf("og:title")).toBeLessThan(html.indexOf("</head>"));
    });

    it("serves the page unchanged when the listing cannot be loaded", async () => {
        vi.stubGlobal("fetch", async () => new Response("{}", { status: 404 }));
        const response = await onRequestGet({
            next: async () => new Response(page, { headers: { "content-type": "text/html" } }),
            env: { API_ORIGIN: "https://api.example.onrender.com" },
            params: { slug: "missing" },
            request: new Request("https://arsaduragi.pages.dev/properties/missing"),
        });
        expect(await response.text()).toBe(page);
    });

    it("adds the listing's tags when the API answers", async () => {
        vi.stubGlobal("fetch", async () => new Response(JSON.stringify({ success: true, data: listing }),
            { status: 200, headers: { "content-type": "application/json" } }));
        const response = await onRequestGet({
            next: async () => new Response(page, { headers: { "content-type": "text/html" } }),
            env: { API_ORIGIN: "https://api.example.onrender.com" },
            params: { slug: "merdakan-1" },
            request: new Request("https://arsaduragi.pages.dev/properties/merdakan-1"),
        });
        expect(await response.text()).toContain('property="og:description"');
    });
});
