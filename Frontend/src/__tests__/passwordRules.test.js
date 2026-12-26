import { describe, expect, it } from "vitest";
import { isStrongPassword, passwordChecks } from "../utils/passwordRules.js";

describe("password rules (same as the backend)", () => {
    it.each(["short1A", "alllowercase1", "ALLUPPERCASE1", "NoDigitsHere"])("rejects %s", (password) => {
        expect(isStrongPassword(password)).toBe(false);
    });

    it("accepts a password that meets every rule", () => {
        expect(isStrongPassword("Passw0rd1")).toBe(true);
        expect(passwordChecks("Passw0rd1")).toEqual({ length: true, upper: true, lower: true, digit: true });
    });
});
