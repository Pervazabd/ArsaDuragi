import { describe, expect, it } from "vitest";
import { authTranslations } from "../i18n/authTranslations.js";
import { contactTranslations } from "../i18n/contactTranslations.js";
import { profileTranslations } from "../i18n/profileTranslations.js";

// A key missing in one language would silently fall back to Turkish/Azerbaijani on that page.
describe.each([
    ["auth", authTranslations],
    ["contact", contactTranslations],
    ["profile", profileTranslations],
])("%s translations", (_, dictionaries) => {
    it("have the same keys in every language", () => {
        const keys = Object.keys(dictionaries.tr).sort();
        for (const [language, dictionary] of Object.entries(dictionaries)) {
            expect(Object.keys(dictionary).sort(), language).toEqual(keys);
        }
    });
});
