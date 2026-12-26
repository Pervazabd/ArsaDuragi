export const PAGE_SIZE = 12;

export const initialFilters = {
    query: "",
    zoning: "",
    district: "",
    minPrice: "",
    maxPrice: "",
    minArea: "",
    maxArea: "",
    sort: "newest",
};

// UI sort option -> backend sortBy / sortOrder
const sortOptions = {
    newest: { sortBy: "listedAt", sortOrder: "desc" },
    "price-asc": { sortBy: "price", sortOrder: "asc" },
    "price-desc": { sortBy: "price", sortOrder: "desc" },
    "area-desc": { sortBy: "area", sortOrder: "desc" },
};

/** Builds the query string for GET /api/properties. Filtering, sorting and paging all happen on the server. */
export function buildQuery(filters, page) {
    const params = new URLSearchParams({ page: String(page), pageSize: String(PAGE_SIZE) });
    const query = filters.query.trim();
    if (query) params.set("search", query);
    if (filters.zoning) params.set("zoning", filters.zoning);
    if (filters.district) params.set("districtId", filters.district);
    for (const key of ["minPrice", "maxPrice", "minArea", "maxArea"]) {
        if (filters[key] !== "" && Number(filters[key]) >= 0) params.set(key, filters[key]);
    }
    const sort = sortOptions[filters.sort] ?? sortOptions.newest;
    params.set("sortBy", sort.sortBy);
    params.set("sortOrder", sort.sortOrder);
    return params.toString();
}
