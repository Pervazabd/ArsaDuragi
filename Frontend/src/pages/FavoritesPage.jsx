import { useEffect, useState } from "react";
import { Link, Navigate, useLocation } from "react-router-dom";
import { ArrowUpRight, Heart, RefreshCw } from "lucide-react";
import PropertyCard from "../components/PropertyCard.jsx";
import { useFavorites } from "../context/useFavorites.js";
import { getMyFavorites } from "../services/api.js";
import { useI18n } from "../i18n/i18nCore.js";
import { usePageTitle } from "../utils/usePageTitle.js";

const gridClass = "grid gap-5 sm:grid-cols-2 lg:grid-cols-3 lg:gap-6";

function SavedListings({ favoriteIds, idsLoading, idsError }) {
    const { t } = useI18n();
    usePageTitle(t("favoritesTitle"));
    const [items, setItems] = useState([]);
    const [result, setResult] = useState(null);
    const [retry, setRetry] = useState(0);

    const ids = new Set(
        favoriteIds
            .map(Number)
            .filter((id) => Number.isSafeInteger(id) && id > 0),
    );
    const idsKey = JSON.stringify([...ids].sort((a, b) => a - b));

    useEffect(() => {
        if (idsLoading || idsError || idsKey === "[]") {
            return;
        }

        let current = true;

        async function loadFavorites() {
            try {
                const payload = await getMyFavorites();
                const rows = payload?.items ?? payload?.Items;

                if (!Array.isArray(rows)) {
                    throw new Error("Favorit elanların siyahısı düzgün formatda deyil.");
                }

                const properties = new Map();

                for (const row of rows) {
                    const property = row?.property ?? row?.Property;
                    const id = Number(
                        row?.propertyAdId ??
                        row?.PropertyAdId ??
                        property?.id ??
                        property?.Id,
                    );

                    if (property && Number.isSafeInteger(id) && id > 0) {
                        properties.set(id, { ...property, id });
                    }
                }

                if (current) {
                    setItems([...properties.values()]);
                    setResult({ idsKey, retry, error: "" });
                }
            } catch (failure) {
                if (current) {
                    setResult({
                        idsKey,
                        retry,
                        error: failure?.message || "Favoritlər yüklənə bilmədi.",
                    });
                }
            }
        }

        loadFavorites();

        return () => {
            current = false;
        };
    }, [idsKey, idsLoading, idsError, retry]);

    const visibleItems = items.filter(({ id }) => ids.has(id));
    const hasCurrentResult = result?.idsKey === idsKey && result.retry === retry;
    const message = idsError
        ? String(idsError.message || idsError)
        : ids.size > 0 && hasCurrentResult
            ? result.error
            : "";

    const refreshing =
        !message && (idsLoading || (ids.size > 0 && !hasCurrentResult));
    const loading = refreshing && visibleItems.length === 0;

    function handleRetry() {
        if (idsError) {
            window.location.reload();
            return;
        }

        setRetry((previous) => previous + 1);
    }

    return (
        <section className="min-h-[65vh] bg-[#f7f5ef] px-4 py-10 sm:px-6 sm:py-14 lg:px-10">
            <div className="mx-auto max-w-7xl">
                <header
                    className="favorites-enter flex flex-wrap items-end justify-between
                        gap-6 rounded-3xl bg-linear-to-br from-[#282820] to-[#745a42]
                        p-6 shadow-lg sm:p-12"
                >
                    <div>
                        <h1 className="font-display text-4xl font-medium tracking-tight text-white sm:text-6xl">
                            {t("favoritesTitle")}
                        </h1>
                        <p className="mt-3 max-w-xl text-sm leading-6 text-[#f2e4d2] sm:text-base">
                            {t("favoritesDescription")}
                        </p>
                    </div>

                    <Link
                        to="/properties"
                        className="inline-flex min-h-11 items-center gap-2 rounded-full
                            bg-[#f3e3cc] px-4 text-sm font-semibold text-[#30261e]
                            transition-colors hover:bg-[#fff4e2] focus-visible:outline-2
                            focus-visible:outline-offset-4 focus-visible:outline-white"
                    >
                        {t("browseListings")}
                        <ArrowUpRight size={17} aria-hidden="true" />
                    </Link>
                </header>

                {message && (
                    <div className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800">
                        <p role="alert">{message}</p>
                        <button
                            type="button"
                            onClick={handleRetry}
                            className="inline-flex min-h-11 items-center gap-2 rounded-full
                                bg-white px-4 font-semibold ring-1 ring-rose-200
                                hover:bg-rose-100 focus-visible:outline-2
                                focus-visible:outline-offset-2 focus-visible:outline-rose-700"
                        >
                            <RefreshCw size={15} aria-hidden="true" />
                            Yenidən sına
                        </button>
                    </div>
                )}

                <div className="mt-7 sm:mt-9" aria-busy={refreshing}>
                    {loading && (
                        <div className={gridClass} aria-hidden="true">
                            {[0, 1, 2].map((index) => (
                                <div
                                    key={index}
                                    className="overflow-hidden rounded-3xl border border-[#eae3d8]
                                        bg-white motion-safe:animate-pulse"
                                >
                                    <div className="aspect-[1.4] bg-[#eae4da]" />
                                    <div className="space-y-4 p-6">
                                        <div className="h-4 w-2/3 rounded-full bg-[#eae4da]" />
                                        <div className="h-4 w-1/3 rounded-full bg-[#eae4da]" />
                                        <div className="h-14 rounded-xl bg-[#f1ede6]" />
                                        <div className="h-8 w-1/2 rounded-lg bg-[#eae4da]" />
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}

                    {visibleItems.length > 0 && (
                        <ul className={`${gridClass} list-none items-stretch p-0`}>
                            {visibleItems.map((property, index) => (
                                <li
                                    key={property.id}
                                    className="favorites-enter min-w-0"
                                    style={{
                                        animationDelay: `${Math.min(index, 5) * 45}ms`,
                                    }}
                                >
                                    <PropertyCard property={property} />
                                </li>
                            ))}
                        </ul>
                    )}

                    {!loading && !message && visibleItems.length === 0 && (
                        <div className="favorites-enter rounded-3xl border border-dashed border-[#dacbb8] bg-white px-5 py-14 text-center sm:py-20">
                            <span className="mx-auto grid size-16 place-items-center rounded-2xl bg-[#f6ebe0] text-[#965539]">
                                <Heart size={27} aria-hidden="true" />
                            </span>
                            <h2 className="mt-5 font-display text-2xl font-medium text-[#28251f] sm:text-3xl">
                                {t("favoritesEmptyTitle")}
                            </h2>
                            <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-[#6c6258]">
                                {t("favoritesEmptyDescription")}
                            </p>
                            <Link
                                to="/properties"
                                className="mt-6 inline-flex min-h-11 items-center gap-2
                                    rounded-full bg-[#282820] px-5 text-sm font-semibold
                                    text-white transition-colors hover:bg-[#514132]
                                    focus-visible:outline-2 focus-visible:outline-offset-4
                                    focus-visible:outline-[#745a42]"
                            >
                                {t("browseListings")}
                                <ArrowUpRight size={16} aria-hidden="true" />
                            </Link>
                        </div>
                    )}
                </div>
            </div>
        </section>
    );
}

export default function FavoritesPage() {
    const { session, favoriteIds, isLoading, error } = useFavorites();
    const { pathname, search, hash } = useLocation();

    if (!session) {
        return (
            <Navigate
                to="/login"
                replace
                state={{ from: `${pathname}${search}${hash}` }}
            />
        );
    }

    return (
        <SavedListings
            key={session.userId}
            favoriteIds={favoriteIds}
            idsLoading={isLoading}
            idsError={error}
        />
    );
} 