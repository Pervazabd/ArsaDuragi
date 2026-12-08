import { describe, expect, it } from "vitest";
import { languages } from "../i18n/i18nCore.js";
import { privacyContent } from "../i18n/privacyContent.js";

// Every language must tell the same story: same sections, same number of points in each.
describe("privacy policy", () => {
    const shape = (content) => content.sections.map((section) => section.items.length);

    it.each(languages.map((language) => language.value))("is complete in %s", (language) => {
        const content = privacyContent[language];
        expect(content?.title).toBeTruthy();
        expect(content.updated).toContain("{date}");
        expect(shape(content)).toEqual(shape(privacyContent.az));
        expect(content.sections.flatMap((section) => section.items).join(" ")).toContain("{email}");
    });
});
