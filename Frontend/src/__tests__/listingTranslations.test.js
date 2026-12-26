import { describe, expect, it } from "vitest";
import { format, listingTranslations, propertyLabels } from "../i18n/listingTranslations.js";

const translator = (language) => (key) => listingTranslations[language][key] ?? key;

describe("format", () => {
    it("fills placeholders and keeps unknown ones", () => {
        expect(format("Page {page} of {total}", { page: 2, total: 5 })).toBe("Page 2 of 5");
        expect(format("Hello {name}")).toBe("Hello {name}");
    });
});

describe("propertyLabels", () => {
    const property = {
        typeCode: "Land", type: "Arsa",
        zoningCode: "Residential", zoning: "Konut imarlı",
        terrainCode: "Flat", terrain: "Düz arazi",
        roadAccessCode: "MainRoadNearby", roadAccess: "Ana yola 300 m", roadDistanceMeters: 300,
        utilityCodes: ["Electricity", "Water"], utilities: ["Elektrik", "Su"],
    };

    it("translates the codes into the selected language", () => {
        const labels = propertyLabels(translator("en"), property);
        expect(labels.zoning).toBe("Residential zoning");
        expect(labels.roadAccess).toBe("300 m to the main road");
        expect(labels.utilities).toEqual(["Electricity", "Water"]);
    });

    it("falls back to the API text for an unknown code", () => {
        const labels = propertyLabels(translator("en"), { ...property, zoningCode: "Mystery", zoning: "Gizemli" });
        expect(labels.zoning).toBe("Gizemli");
    });

    it("has the same keys in every language", () => {
        const keys = Object.keys(listingTranslations.tr).sort();
        for (const [language, dictionary] of Object.entries(listingTranslations)) {
            expect(Object.keys(dictionary).sort(), language).toEqual(keys);
        }
    });
});
