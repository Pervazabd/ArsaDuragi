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
