import { afterEach, describe, expect, it, vi } from "vitest";
import { proxy } from "../../functions/_proxy.js";

describe("Cloudflare Pages proxy", () => {
    afterEach(() => vi.unstubAllGlobals());

    it("forwards to the API with the visitor IP and the shared secret", async () => {
        let sent;
        vi.stubGlobal("fetch", async (url, init) => {
            sent = { url: String(url), init };
            return new Response("{}", { status: 200, headers: { "Set-Cookie": "arsaDuragi.refresh=abc; Path=/api/auth; HttpOnly" } });
        });

        const request = new Request("https://arsaduragi.pages.dev/api/properties?page=2", {
            headers: { "CF-Connecting-IP": "203.0.113.7", "X-Client-IP": "6.6.6.6", Cookie: "a=b" },
        });
        const response = await proxy({ request, env: { API_ORIGIN: "https://api.example.onrender.com", PROXY_SECRET: "s3cret" } });

        expect(sent.url).toBe("https://api.example.onrender.com/api/properties?page=2");
        expect(sent.init.headers.get("X-Client-IP")).toBe("203.0.113.7"); // a faked header is replaced
        expect(sent.init.headers.get("X-Proxy-Secret")).toBe("s3cret");
        expect(sent.init.headers.get("Cookie")).toBe("a=b");
        expect(sent.init.body).toBeUndefined();
        expect(response.headers.get("Set-Cookie")).toContain("arsaDuragi.refresh=abc");
    });

    it("never forwards a client-supplied secret or IP when no secret is configured", async () => {
        let headers;
        vi.stubGlobal("fetch", async (_, init) => { headers = init.headers; return new Response(null, { status: 204 }); });

        const request = new Request("https://x.pages.dev/api/auth/logout", {
            method: "POST",
            body: "{}",
            headers: { "X-Proxy-Secret": "guess", "X-Client-IP": "1.2.3.4" },
        });
        await proxy({ request, env: { API_ORIGIN: "https://api.example.com" } });

        expect(headers.has("X-Proxy-Secret")).toBe(false);
        expect(headers.has("X-Client-IP")).toBe(false);
    });

    it("explains a missing configuration", async () => {
        const response = await proxy({ request: new Request("https://x.pages.dev/api/cities"), env: {} });
        expect(response.status).toBe(500);
    });
});
