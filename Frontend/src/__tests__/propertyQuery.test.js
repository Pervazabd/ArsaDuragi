import { describe, expect, it } from "vitest";
import { buildQuery, initialFilters } from "../utils/propertyQuery.js";

const parse = (query) => Object.fromEntries(new URLSearchParams(query));

describe("buildQuery", () => {
    it("sends only paging and the default sort when no filter is set", () => {
        expect(parse(buildQuery(initialFilters, 1))).toEqual({
            page: "1",
            pageSize: "12",
            sortBy: "listedAt",
            sortOrder: "desc",
        });
    });

    it("maps the UI filters to the API parameters", () => {
        const filters = {
            ...initialFilters,
            query: "  Merdakan ",
            zoning: "Residential",
            district: "4",
            minPrice: "1000",
            maxArea: "900",
            sort: "price-asc",
        };

        expect(parse(buildQuery(filters, 3))).toEqual({
            page: "3",
            pageSize: "12",
            search: "Merdakan",
            zoning: "Residential",
            districtId: "4",
            minPrice: "1000",
            maxArea: "900",
            sortBy: "price",
            sortOrder: "asc",
        });
    });

    it("drops negative numbers and falls back to the newest sort", () => {
        const query = parse(buildQuery({ ...initialFilters, minPrice: "-5", sort: "nonsense" }, 1));
        expect(query.minPrice).toBeUndefined();
        expect(query.sortBy).toBe("listedAt");
    });
});
