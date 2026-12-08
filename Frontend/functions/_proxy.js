// Cloudflare Pages Functions: /api/* and /sitemap.xml are forwarded to the backend on Render.
// The browser therefore talks to one origin only: no CORS, and the HttpOnly refresh-token cookie is a
// first-party cookie (it would be blocked as a third-party cookie between *.pages.dev and *.onrender.com).
//
// Environment variables (Pages > Settings > Variables and Secrets):
//   API_ORIGIN    e.g. https://arsaduragi-api.onrender.com
//   PROXY_SECRET  same value as ForwardedHeaders__ProxySecret on Render (lets the API see the visitor's IP)

const HOP_BY_HOP = ["host", "connection", "keep-alive", "transfer-encoding", "upgrade", "x-proxy-secret", "x-client-ip"];

export async function proxy({ request, env }) {
    if (!env.API_ORIGIN) {
        return new Response("API_ORIGIN is not configured for this Pages project.", { status: 500 });
    }

    const incoming = new URL(request.url);
    const target = new URL(incoming.pathname + incoming.search, env.API_ORIGIN);

    const headers = new Headers(request.headers);
    for (const name of HOP_BY_HOP) headers.delete(name);

    const visitorIp = request.headers.get("CF-Connecting-IP");
    if (visitorIp && env.PROXY_SECRET) {
        headers.set("X-Client-IP", visitorIp);
        headers.set("X-Proxy-Secret", env.PROXY_SECRET);
    }

    const hasBody = !["GET", "HEAD"].includes(request.method);
    const response = await fetch(target, {
        method: request.method,
        headers,
        body: hasBody ? request.body : undefined,
        redirect: "manual",
    });

    // Re-wrap so the headers (Set-Cookie included) can be passed on unchanged.
    return new Response(response.body, response);
}
