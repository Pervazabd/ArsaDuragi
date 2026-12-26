import { beforeEach, describe, expect, it } from "vitest";

// A tiny in-memory localStorage / window, so the session helpers run in Node without a browser.
const store = new Map();
globalThis.localStorage = {
    getItem: (key) => (store.has(key) ? store.get(key) : null),
    setItem: (key, value) => store.set(key, String(value)),
    removeItem: (key) => store.delete(key),
};
globalThis.window = globalThis.window ?? new EventTarget();

const { getSession, saveSession, updateStoredProfile, clearSession } = await import("../services/api.js");

describe("session storage", () => {
    beforeEach(() => store.clear());

    it("never stores the refresh token (it lives in an HttpOnly cookie)", () => {
        saveSession({ userId: "u1", fullName: "Ada", email: "ada@gmail.com", roles: ["User"], accessToken: "a", refreshToken: "secret" });
        expect(getSession().refreshToken).toBeUndefined();
        expect(store.get("arsaDuragi.session")).not.toContain("secret");
    });

    it("updates the stored name and roles after a profile change", () => {
        saveSession({ userId: "u1", fullName: "Ada", email: "ada@gmail.com", roles: ["User"], accessToken: "a" });
        updateStoredProfile({ fullName: "Ada L.", roles: ["User", "Admin"] });
        expect(getSession()).toMatchObject({ fullName: "Ada L.", email: "ada@gmail.com", roles: ["User", "Admin"] });
    });

    it("treats broken JSON as no session", () => {
        store.set("arsaDuragi.session", "{not json");
        expect(getSession()).toBeNull();
        clearSession();
        expect(store.size).toBe(0);
    });
});

describe("expired access tokens", () => {
    const jwt = (exp) => `x.${btoa(JSON.stringify({ exp })).replace(/=+$/, "")}.y`;

    beforeEach(() => store.clear());

    it("detects an expired or soon expiring token", async () => {
        const { tokenExpiresSoon } = await import("../services/api.js");
        const now = Date.now();
        expect(tokenExpiresSoon(jwt(Math.floor(now / 1000) - 10), now)).toBe(true);
        expect(tokenExpiresSoon(jwt(Math.floor(now / 1000) + 10), now)).toBe(true);
        expect(tokenExpiresSoon(jwt(Math.floor(now / 1000) + 600), now)).toBe(false);
        expect(tokenExpiresSoon("not-a-jwt", now)).toBe(false);
    });

    it("refreshes before the request, so no request leaves with the expired token", async () => {
        const { apiRequest } = await import("../services/api.js");
        const expired = jwt(Math.floor(Date.now() / 1000) - 60);
        const fresh = jwt(Math.floor(Date.now() / 1000) + 900);
        saveSession({ userId: "u1", fullName: "Ada", email: "ada@gmail.com", roles: ["User"], accessToken: expired });

        const calls = [];
        globalThis.fetch = async (url, init) => {
            calls.push({ url, auth: new Headers(init.headers).get("Authorization") });
            const data = url.endsWith("/auth/refresh")
                ? { userId: "u1", fullName: "Ada", email: "ada@gmail.com", roles: ["User"], accessToken: fresh }
                : [1, 2];
            return new Response(JSON.stringify({ success: true, data }), { status: 200, headers: { "Content-Type": "application/json" } });
        };

        // two parallel calls, like React StrictMode in development
        const [first, second] = await Promise.all([apiRequest("/favorites/ids"), apiRequest("/favorites/ids")]);

        expect(first).toEqual([1, 2]);
        expect(second).toEqual([1, 2]);
        expect(calls.filter((call) => call.url.endsWith("/auth/refresh"))).toHaveLength(1);
        expect(calls.filter((call) => call.auth === `Bearer ${expired}`)).toHaveLength(0);
        expect(getSession().accessToken).toBe(fresh);
    });

    it("keeps the session when the refresh fails because of the network", async () => {
        const { apiRequest } = await import("../services/api.js");
        const expired = jwt(Math.floor(Date.now() / 1000) - 60);
        saveSession({ userId: "u1", fullName: "Ada", email: "ada@gmail.com", roles: ["User"], accessToken: expired });

        globalThis.fetch = async () => {
            throw new TypeError("Failed to fetch");
        };

        await expect(apiRequest("/favorites/ids")).rejects.toThrow("Failed to fetch");
        expect(getSession()?.accessToken).toBe(expired);
    });

    it("ends the session when the API refuses the refresh token", async () => {
        const { apiRequest } = await import("../services/api.js");
        const expired = jwt(Math.floor(Date.now() / 1000) - 60);
        saveSession({ userId: "u1", fullName: "Ada", email: "ada@gmail.com", roles: ["User"], accessToken: expired });

        globalThis.fetch = async () => new Response(JSON.stringify({ success: false, message: "Invalid refresh token." }),
            { status: 401, headers: { "Content-Type": "application/json" } });

        await expect(apiRequest("/favorites/ids")).rejects.toThrow("Invalid refresh token.");
        expect(getSession()).toBeNull();
    });
});
