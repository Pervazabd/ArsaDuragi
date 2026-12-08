import { describe, expect, it } from "vitest";
import { timeAgo } from "../utils/format.js";
import { exactPoint, mapQuery, parseCoordinates } from "../utils/location.js";

describe("mapQuery", () => {
    it("adds district and city only when the address does not already name them", () => {
        expect(mapQuery({ address: "Merdakan, Bakü", district: "Merdakan", city: "Bakü" })).toBe("Merdakan, Bakü");
        expect(mapQuery({ address: "Sahil küçəsi 5", district: "Bilgah", city: "Bakı" })).toBe("Sahil küçəsi 5, Bilgah, Bakı");
        expect(mapQuery({ address: "", district: "Zabrat", city: "" })).toBe("Zabrat");
    });
});

describe("timeAgo", () => {
    const now = Date.UTC(2026, 11, 9, 12);

    it("speaks in days, months and years", () => {
        expect(timeAgo(new Date(now - 3 * 86_400_000).toISOString(), "en", now)).toBe("3 days ago");
        expect(timeAgo(new Date(now - 65 * 86_400_000).toISOString(), "en", now)).toBe("2 months ago");
        expect(timeAgo(new Date(now - 800 * 86_400_000).toISOString(), "en", now)).toBe("2 years ago");
        expect(timeAgo(new Date(now - 3_600_000).toISOString(), "en", now)).toBe("today");
    });

    it("is empty for a missing or broken date", () => {
        expect(timeAgo(null, "en", now)).toBe("");
        expect(timeAgo("not a date", "en", now)).toBe("");
    });
});

describe("coordinates", () => {
    it("reads what Google Maps gives: a pair or a whole link", () => {
        expect(parseCoordinates("40.4093, 49.8671")).toEqual({ latitude: 40.4093, longitude: 49.8671 });
        expect(parseCoordinates("40.4093 49.8671")).toEqual({ latitude: 40.4093, longitude: 49.8671 });
        expect(parseCoordinates("https://www.google.com/maps/@40.40931,49.86712,15z")).toEqual({ latitude: 40.40931, longitude: 49.86712 });
    });

    it("tells an empty box apart from nonsense", () => {
        expect(parseCoordinates("  ")).toBeNull();
        expect(parseCoordinates("Merdakan")).toBeUndefined();
        expect(parseCoordinates("95, 10")).toBeUndefined();
    });

    it("uses the exact point only when both numbers exist", () => {
        expect(exactPoint({ latitude: 40.4, longitude: 49.8 })).toBe("40.4,49.8");
        expect(exactPoint({ latitude: 40.4, longitude: null })).toBeNull();
        expect(exactPoint({})).toBeNull();
    });
});
