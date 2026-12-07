import { useEffect, useState } from "react";
import {
    ArrowDownWideNarrow,
    ChevronLeft,
    ChevronRight,
    MapPin,
    RotateCcw,
    Search,
    SlidersHorizontal,
} from "lucide-react";
import { apiRequest } from "../services/api.js";
import DropdownSelect from "../components/DropdownSelect.jsx";
import PropertyCard from "../components/PropertyCard.jsx";
import Reveal from "../components/Reveal.jsx";
import { useI18n } from "../i18n/I18nContext.jsx";
import { format } from "../i18n/listingTranslations.js";
import { usePageTitle } from "../utils/usePageTitle.js";

const PAGE_SIZE = 12;
const FILTER_DELAY_MS = 350;

const initialFilters = {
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
function buildQuery(filters, page) {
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

const fieldClass =
    "mt-2 h-11 w-full rounded-xl border border-ink/10 bg-[#d9d5ce] px-3 text-sm text-ink outline-none transition placeholder:text-muted/70 focus:border-ochre focus:ring-2 focus:ring-ochre/15";
const labelClass = "text-xs font-semibold tracking-wide text-coal";

function FilterField({ label, children }) {
    return (
        <div>
            <span className={labelClass}>{label}</span>
            {children}
        </div>
    );
}

function PropertiesPage() {
    const { t } = useI18n();
    usePageTitle(t("listingsTitle"));
    const [filters, setFilters] = useState(initialFilters);
    const [appliedFilters, setAppliedFilters] = useState(initialFilters);
    const [page, setPage] = useState(1);
    const [districts, setDistricts] = useState([]);
    const [result, setResult] = useState({ key: null, items: [], totalCount: 0, totalPages: 0, error: "" });

    // Typing in the price / area / search boxes should not fire a request per keystroke.
    useEffect(() => {
        const timer = window.setTimeout(() => setAppliedFilters(filters), FILTER_DELAY_MS);
        return () => window.clearTimeout(timer);
    }, [filters]);

    useEffect(() => {
        let cancelled = false;
        apiRequest("/districts", { auth: false })
            .then((items) => {
                if (!cancelled && Array.isArray(items)) {
                    setDistricts([...items].sort((a, b) => a.name.localeCompare(b.name, "tr")));
                }
            })
            .catch(() => { /* the district filter simply stays empty */ });
        return () => {
            cancelled = true;
        };
    }, []);

    const requestKey = buildQuery(appliedFilters, page);

    useEffect(() => {
        let cancelled = false;

        apiRequest(`/properties?${requestKey}`, { auth: false })
            .then((data) => {
                if (cancelled) return;
                setResult({
                    key: requestKey,
                    items: data?.items ?? [],
                    totalCount: data?.totalCount ?? 0,
                    totalPages: data?.totalPages ?? 0,
                    error: "",
                });
            })
            .catch((error) => {
                if (cancelled) return;
                setResult({
                    key: requestKey,
                    items: [],
                    totalCount: 0,
                    totalPages: 0,
                    error: error.message || "failed",
                });
            });

        return () => {
            cancelled = true;
        };
    }, [requestKey]);

    const loading = result.key !== requestKey;
    const apiError = result.error === "failed" ? t("listingsLoadError") : result.error;
    const properties = result.items;

    const updateFilter = (key, value) => {
        setFilters((current) => ({ ...current, [key]: value }));
        setPage(1);
    };

    const resetFilters = () => {
        setFilters(initialFilters);
        setPage(1);
    };

    const goToPage = (nextPage) => {
        setPage(nextPage);
        document.getElementById("property-results")?.scrollIntoView({ behavior: "smooth", block: "start" });
    };

    const activeFilterCount = Object.entries(filters).filter(
        ([key, value]) => key !== "sort" && value !== "",
    ).length;

    return (
        <div className="min-h-[70vh]">
            <section className="border-b border-ink/10 bg-[#cbc6bd]">
                <Reveal className="mx-auto max-w-7xl px-5 py-12 sm:px-8 sm:py-16 lg:px-12">
                    <span className="mb-3 block text-[11px] font-semibold tracking-[0.22em] text-ochre uppercase">
                        {t("portfolioEyebrow")}
                    </span>
                    <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
                        <div>
                            <h1 className="font-display text-4xl leading-tight font-medium tracking-[-0.025em] text-ink sm:text-5xl">
                                {t("listingsTitle")}
                            </h1>
                            <p className="mt-3 max-w-2xl text-sm leading-6 text-muted sm:text-base">
                                {t("listingsIntro")}
                            </p>
                        </div>
                        <div className="flex shrink-0 items-center gap-3 text-sm text-muted">
                            <span className="grid size-10 place-items-center rounded-xl bg-[#b9b2a7] text-coal">
                                <MapPin size={18} />
                            </span>
                            {t("bakuArea")}
                        </div>
                    </div>

                    <label className="mt-8 flex h-14 max-w-3xl items-center gap-3 rounded-2xl border border-ink/10 bg-[#e0ddd7] px-4 shadow-sm focus-within:border-ochre focus-within:ring-2 focus-within:ring-ochre/15">
                        <Search className="shrink-0 text-muted" size={20} />
                        <input
                            className="h-full min-w-0 flex-1 bg-transparent text-sm text-ink outline-none placeholder:text-muted/75 sm:text-base"
                            type="search"
                            value={filters.query}
                            onChange={(event) =>
                                updateFilter("query", event.target.value)
                            }
                            placeholder={t("listingSearchPlaceholder")}
                            aria-label={t("listingSearchAria")}
                        />
                    </label>
                </Reveal>
            </section>

            <section className="mx-auto max-w-7xl px-5 py-10 sm:px-8 sm:py-14 lg:px-12">
                <div className="grid items-start gap-8 lg:grid-cols-[270px_minmax(0,1fr)]">
                    <Reveal
                        as="aside"
                        className="rounded-2xl border border-ink/10 bg-surface p-5 sm:p-6"
                    >
                        <div className="flex items-center justify-between border-b border-ink/10 pb-4">
                            <h2 className="flex items-center gap-2 font-semibold text-ink">
                                <SlidersHorizontal
                                    size={18}
                                    className="text-ochre"
                                />
                                {t("listingFilters")}
                            </h2>
                            {activeFilterCount > 0 && (
                                <span className="grid size-6 place-items-center rounded-full bg-coal text-xs font-semibold text-white">
                                    {activeFilterCount}
                                </span>
                            )}
                        </div>

                        <div className="mt-5 space-y-5">
                            <FilterField label={t("filterZoning")}>
                                <DropdownSelect
                                    ariaLabel={t("filterZoning")}
                                    value={filters.zoning}
                                    onChange={(value) =>
                                        updateFilter("zoning", value)
                                    }
                                    options={[
                                        {
                                            value: "",
                                            label: t("allZonings"),
                                        },
                                        {
                                            value: "Residential",
                                            label: t("zoning_Residential"),
                                        },
                                        {
                                            value: "Agricultural",
                                            label: t("zoning_Agricultural"),
                                        },
                                        {
                                            value: "Investment",
                                            label: t("zoning_Investment"),
                                        },
                                    ]}
                                />
                            </FilterField>

                            <FilterField label={t("filterDistrict")}>
                                <DropdownSelect
                                    ariaLabel={t("filterDistrict")}
                                    value={filters.district}
                                    onChange={(value) =>
                                        updateFilter("district", value)
                                    }
                                    options={[
                                        {
                                            value: "",
                                            label: t("allDistricts"),
                                        },
                                        ...districts.map((district) => ({
                                            value: String(district.id),
                                            label: district.name,
                                        })),
                                    ]}
                                />
                            </FilterField>

                            <div>
                                <span className={labelClass}>
                                    {t("priceRange")}
                                </span>
                                <div className="mt-2 grid grid-cols-2 gap-2">
                                    <input
                                        className={fieldClass.replace("mt-2 ", "")}
                                        type="number"
                                        min="0"
                                        inputMode="numeric"
                                        placeholder={t("minValue")}
                                        aria-label={`${t("priceRange")} – ${t("minValue")}`}
                                        value={filters.minPrice}
                                        onChange={(event) =>
                                            updateFilter(
                                                "minPrice",
                                                event.target.value,
                                            )
                                        }
                                    />
                                    <input
                                        className={fieldClass.replace("mt-2 ", "")}
                                        type="number"
                                        min="0"
                                        inputMode="numeric"
                                        placeholder={t("maxValue")}
                                        aria-label={`${t("priceRange")} – ${t("maxValue")}`}
                                        value={filters.maxPrice}
                                        onChange={(event) =>
                                            updateFilter(
                                                "maxPrice",
                                                event.target.value,
                                            )
                                        }
                                    />
                                </div>
                            </div>

                            <div>
                                <span className={labelClass}>{t("areaRange")}</span>
                                <div className="mt-2 grid grid-cols-2 gap-2">
                                    <input
                                        className={fieldClass.replace("mt-2 ", "")}
                                        type="number"
                                        min="0"
                                        inputMode="numeric"
                                        placeholder={t("minValue")}
                                        aria-label={`${t("areaRange")} – ${t("minValue")}`}
                                        value={filters.minArea}
                                        onChange={(event) =>
                                            updateFilter(
                                                "minArea",
                                                event.target.value,
                                            )
                                        }
                                    />
                                    <input
                                        className={fieldClass.replace("mt-2 ", "")}
                                        type="number"
                                        min="0"
                                        inputMode="numeric"
                                        placeholder={t("maxValue")}
                                        aria-label={`${t("areaRange")} – ${t("maxValue")}`}
                                        value={filters.maxArea}
                                        onChange={(event) =>
                                            updateFilter(
                                                "maxArea",
                                                event.target.value,
                                            )
                                        }
                                    />
                                </div>
                            </div>
                        </div>

                        <button
                            className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-xl border border-ink/10 px-4 py-3 text-sm font-semibold text-coal transition hover:bg-sand"
                            type="button"
                            onClick={resetFilters}
                        >
                            <RotateCcw size={15} />
                            {t("clearFilters")}
                        </button>
                    </Reveal>

                    <div id="property-results" className="min-w-0 scroll-mt-24">
                        <div className="mb-6 flex flex-col gap-4 border-b border-ink/10 pb-5 sm:flex-row sm:items-center sm:justify-between">
                            <div>
                                <p className="font-semibold text-ink">
                                    {loading ? t("searching") : format(t("resultsCount"), { count: result.totalCount })}
                                </p>
                                <p className="mt-1 text-xs text-muted">
                                    {t("resultsHint")}
                                </p>
                            </div>
                            <div className="flex w-full items-center gap-2 self-start sm:w-auto sm:self-auto">
                                <ArrowDownWideNarrow
                                    size={17}
                                    className="ml-1 shrink-0 text-muted"
                                />
                                <DropdownSelect
                                    className="sm:w-[245px]"
                                    variant="compact"
                                    value={filters.sort}
                                    ariaLabel={t("sortAria")}
                                    onChange={(value) =>
                                        updateFilter("sort", value)
                                    }
                                    options={[
                                        {
                                            value: "newest",
                                            label: t("sortNewest"),
                                            description: t("sortNewestHint"),
                                        },
                                        {
                                            value: "price-asc",
                                            label: t("sortPriceAsc"),
                                            description: t("sortPriceAscHint"),
                                        },
                                        {
                                            value: "price-desc",
                                            label: t("sortPriceDesc"),
                                            description: t("sortPriceDescHint"),
                                        },
                                        {
                                            value: "area-desc",
                                            label: t("sortAreaDesc"),
                                            description: t("sortAreaDescHint"),
                                        },
                                    ]}
                                />
                            </div>
                        </div>

                        {loading ? (
                            <div className="flex min-h-72 items-center justify-center text-sm text-muted">
                                {t("listingsLoading")}
                            </div>
                        ) : apiError ? (
                            <div className="flex min-h-72 items-center justify-center text-center text-sm text-red-600">
                                {apiError}
                            </div>
                        ) : properties.length > 0 ? (
                            <>
                                <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
                                    {properties.map((property, index) => (
                                        <Reveal
                                            key={property.id}
                                            className="h-full"
                                            delay={(index % 6) * 70}
                                        >
                                            <PropertyCard property={property} />
                                        </Reveal>
                                    ))}
                                </div>
                                {result.totalPages > 1 && (
                                    <nav
                                        className="mt-10 flex items-center justify-center gap-3"
                                        aria-label={t("pagesAria")}
                                    >
                                        <button
                                            className="inline-flex items-center gap-1 rounded-xl border border-ink/10 px-4 py-2.5 text-sm font-semibold text-coal transition hover:bg-sand disabled:pointer-events-none disabled:opacity-40"
                                            type="button"
                                            disabled={page <= 1}
                                            onClick={() => goToPage(page - 1)}
                                        >
                                            <ChevronLeft size={16} />
                                            {t("previousPage")}
                                        </button>
                                        <span className="text-sm text-muted">
                                            {format(t("pageOf"), { page, total: result.totalPages })}
                                        </span>
                                        <button
                                            className="inline-flex items-center gap-1 rounded-xl border border-ink/10 px-4 py-2.5 text-sm font-semibold text-coal transition hover:bg-sand disabled:pointer-events-none disabled:opacity-40"
                                            type="button"
                                            disabled={page >= result.totalPages}
                                            onClick={() => goToPage(page + 1)}
                                        >
                                            {t("nextPage")}
                                            <ChevronRight size={16} />
                                        </button>
                                    </nav>
                                )}
                            </>
                        ) : (
                            <div className="flex min-h-72 flex-col items-center justify-center rounded-2xl border border-dashed border-ink/20 bg-surface/60 px-6 text-center">
                                <span className="grid size-12 place-items-center rounded-full bg-sand text-muted">
                                    <Search size={22} />
                                </span>
                                <h2 className="mt-4 text-lg font-semibold text-ink">
                                    {t("noResultsTitle")}
                                </h2>
                                <p className="mt-2 max-w-sm text-sm leading-6 text-muted">
                                    {t("noResultsText")}
                                </p>
                                <button
                                    className="mt-5 rounded-xl bg-coal px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-coal-dark"
                                    type="button"
                                    onClick={resetFilters}
                                >
                                    {t("showAllListings")}
                                </button>
                            </div>
                        )}
                    </div>
                </div>
            </section>
        </div>
    );
}

export default PropertiesPage;
