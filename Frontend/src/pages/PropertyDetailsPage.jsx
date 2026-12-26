import { useEffect, useState } from "react";
import {
    ArrowLeft,
    CalendarDays,
    Check,
    ChevronLeft,
    ChevronRight,
    ExternalLink,
    ImageOff,
    LandPlot,
    MapPin,
    Maximize2,
    Route,
    Ruler,
} from "lucide-react";
import { Link, useParams } from "react-router-dom";
import { formatPrice, timeAgo } from "../utils/format.js";
import { exactPoint, mapQuery } from "../utils/location.js";
import { apiRequest } from "../services/api.js";
import Reveal from "../components/Reveal.jsx";
import FavoriteButton from "../components/FavoriteButton.jsx";
import PhotoLightbox from "../components/PhotoLightbox.jsx";
import PropertyCard from "../components/PropertyCard.jsx";
import { siteInfo } from "../data/siteInfo.js";
import { useI18n } from "../i18n/i18nCore.js";
import { format, propertyLabels } from "../i18n/listingTranslations.js";
import { usePageTitle } from "../utils/usePageTitle.js";

/** Main photo first (the API already orders them), falling back to the single list image. */
function photosOf(property) {
    const urls = (property.images ?? []).map((image) => image.url).filter(Boolean);
    if (urls.length) return urls;
    return property.image ? [property.image] : [];
}

/** Small copies for the thumbnail strip (the big photo when there is no small one). */
function thumbnailsOf(property, photos) {
    const images = (property.images ?? []).filter((image) => image.url);
    return photos.map((url, index) => images[index]?.thumbnailUrl || url);
}

function Gallery({ property, t }) {
    const photos = photosOf(property);
    const thumbnails = thumbnailsOf(property, photos);
    const [current, setCurrent] = useState(0);
    const [fullScreen, setFullScreen] = useState(false);
    const index = Math.min(current, Math.max(photos.length - 1, 0));
    const count = photos.length;

    const move = (step) => setCurrent((index + step + count) % count);

    return (
        <div>
            <div className="relative aspect-[1.35] overflow-hidden bg-sand">
                {count ? (
                    <button
                        type="button"
                        onClick={() => setFullScreen(true)}
                        aria-label={t("openGallery")}
                        className="group/photo block size-full cursor-zoom-in"
                    >
                        <img
                            key={photos[index]}
                            className="size-full object-cover"
                            src={photos[index]}
                            alt={format(t("photoAlt"), { title: property.title, index: index + 1 })}
                            fetchPriority={index === 0 ? "high" : "auto"}
                        />
                        <span className="absolute bottom-4 left-4 grid size-10 place-items-center rounded-full bg-black/55 text-white opacity-80 transition group-hover/photo:opacity-100">
                            <Maximize2 size={17} aria-hidden="true" />
                        </span>
                    </button>
                ) : (
                    <div className="grid size-full place-items-center text-muted">
                        <ImageOff size={40} aria-hidden="true" />
                    </div>
                )}

                <span className="absolute top-5 left-5 inline-flex items-center gap-2 rounded-full bg-coal-dark/90 px-4 py-2 text-xs font-semibold text-white backdrop-blur">
                    <LandPlot size={15} className="text-[#d2b184]" />
                    {t("landForSale")}
                </span>

                <FavoriteButton propertyId={property.id} className="!absolute top-4 right-4 z-10" />

                {count > 1 && (
                    <>
                        <button
                            type="button"
                            onClick={() => move(-1)}
                            aria-label={t("previousPhoto")}
                            className="absolute top-1/2 left-3 grid size-10 -translate-y-1/2 place-items-center rounded-full bg-white/90 text-coal shadow hover:bg-white"
                        >
                            <ChevronLeft size={20} />
                        </button>
                        <button
                            type="button"
                            onClick={() => move(1)}
                            aria-label={t("nextPhoto")}
                            className="absolute top-1/2 right-3 grid size-10 -translate-y-1/2 place-items-center rounded-full bg-white/90 text-coal shadow hover:bg-white"
                        >
                            <ChevronRight size={20} />
                        </button>
                        <span className="absolute right-4 bottom-4 rounded-full bg-black/60 px-3 py-1 text-xs font-semibold text-white">
                            {index + 1} / {count}
                        </span>
                    </>
                )}
            </div>

            {count > 1 && (
                <div className="flex gap-2 overflow-x-auto px-5 pt-4 sm:px-6">
                    {photos.map((url, photoIndex) => (
                        <button
                            key={url}
                            type="button"
                            onClick={() => setCurrent(photoIndex)}
                            aria-label={format(t("showPhoto"), { index: photoIndex + 1 })}
                            aria-current={photoIndex === index}
                            className={`h-16 w-20 shrink-0 overflow-hidden rounded-lg border-2 transition ${photoIndex === index ? "border-ochre" : "border-transparent opacity-70 hover:opacity-100"}`}
                        >
                            <img src={thumbnails[photoIndex]} alt="" loading="lazy" className="size-full object-cover" />
                        </button>
                    ))}
                </div>
            )}

            {fullScreen && count > 0 && (
                <PhotoLightbox
                    photos={photos}
                    index={index}
                    onIndexChange={setCurrent}
                    onClose={() => setFullScreen(false)}
                    labels={{
                        dialog: format(t("galleryDialog"), { title: property.title }),
                        close: t("closeGallery"),
                        previous: t("previousPhoto"),
                        next: t("nextPhoto"),
                        photo: (photoIndex) => format(t("photoAlt"), { title: property.title, index: photoIndex + 1 }),
                    }}
                />
            )}
        </div>
    );
}

/** The exact point when the admin entered coordinates, otherwise an approximate area found by the address. */
function LocationSection({ property, t }) {
    const address = mapQuery(property);
    const point = exactPoint(property);
    const target = point ?? address;
    if (!target) return null;

    const embedUrl = `https://maps.google.com/maps?q=${encodeURIComponent(target)}&z=${point ? 16 : 13}&output=embed`;
    const mapsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(target)}`;

    return (
        <section className="mt-10 overflow-hidden rounded-2xl border border-ink/10 bg-surface">
            <div className="flex flex-wrap items-end justify-between gap-3 p-5 sm:p-6">
                <div>
                    <h2 className="font-display text-3xl font-medium text-ink">{t("locationTitle")}</h2>
                    <p className="mt-2 flex items-center gap-2 text-sm text-muted">
                        <MapPin size={16} className="shrink-0 text-ochre" />
                        {address || target}
                    </p>
                </div>
                <a
                    href={mapsUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 rounded-xl border border-ink/15 px-4 py-2.5 text-sm font-semibold text-coal transition hover:bg-sand"
                >
                    {t("openInMaps")}
                    <ExternalLink size={15} />
                </a>
            </div>
            <iframe
                title={format(t("mapFrameTitle"), { title: property.title })}
                src={embedUrl}
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
                className="block h-[320px] w-full border-0 sm:h-[400px]"
            />
            {!point && <p className="px-5 py-3 text-xs text-muted sm:px-6">{t("locationHint")}</p>}
        </section>
    );
}

/** Up to three other active listings from the same district (hidden when there are none). */
function SimilarListings({ property, t }) {
    const [result, setResult] = useState({ id: null, items: [] });

    useEffect(() => {
        let cancelled = false;
        const params = new URLSearchParams({
            districtId: String(property.districtId),
            pageSize: "4",
            sortBy: "listedAt",
            sortOrder: "desc",
        });

        apiRequest(`/properties?${params}`, { auth: false })
            .then((data) => {
                if (cancelled) return;
                const items = (data?.items ?? []).filter((item) => item.id !== property.id).slice(0, 3);
                setResult({ id: property.id, items });
            })
            .catch(() => {
                if (!cancelled) setResult({ id: property.id, items: [] });
            });

        return () => {
            cancelled = true;
        };
    }, [property.id, property.districtId]);

    const items = result.id === property.id ? result.items : [];
    if (items.length === 0) return null;

    return (
        <section className="mt-14">
            <h2 className="font-display text-3xl font-medium text-ink sm:text-4xl">{t("similarListings")}</h2>
            <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {items.map((item) => (
                    <PropertyCard key={item.id} property={item} />
                ))}
            </div>
        </section>
    );
}

function PropertyDetailsPage() {
    const { id } = useParams();
    const { t, language } = useI18n();
    const [result, setResult] = useState({ id: null, property: null, error: "" });

    useEffect(() => {
        let cancelled = false;

        apiRequest(`/properties/${encodeURIComponent(id)}`, { auth: false })
            .then((data) => {
                if (!cancelled) setResult({ id, property: data, error: "" });
            })
            .catch((err) => {
                if (!cancelled) setResult({ id, property: null, error: err.status === 404 ? "" : err.message });
            });

        return () => {
            cancelled = true;
        };
    }, [id]);

    const loading = result.id !== id;
    const { property, error } = result;
    usePageTitle(property?.title);

    if (loading) {
        return (
            <Reveal
                as="section"
                className="mx-auto flex min-h-[60vh] max-w-7xl items-center justify-center px-5"
            >
                <p className="text-sm font-medium text-muted">{t("listingLoading")}</p>
            </Reveal>
        );
    }

    if (error || !property) {
        return (
            <Reveal
                as="section"
                className="mx-auto flex min-h-[60vh] max-w-7xl flex-col items-center justify-center px-5 text-center"
            >
                <span className="text-sm font-semibold tracking-[0.2em] text-ochre uppercase">
                    {t("listingNotFound")}
                </span>
                <h1 className="mt-3 font-display text-4xl text-ink">
                    {error || t("listingGone")}
                </h1>
                <Link
                    className="mt-6 rounded-xl bg-coal px-5 py-3 text-sm font-semibold text-white"
                    to="/properties"
                >
                    {t("backToListings")}
                </Link>
            </Reveal>
        );
    }

    const labels = propertyLabels(t, property);
    const listedWhen = timeAgo(property.listedAt ?? property.createdAt, language);

    return (
        <article className="mx-auto max-w-7xl px-5 py-8 sm:px-8 sm:py-12 lg:px-12">
            <Link
                className="mb-6 inline-flex items-center gap-2 text-sm font-semibold text-coal transition hover:text-ochre"
                to="/properties"
            >
                <ArrowLeft size={17} />
                {t("backToListings")}
            </Link>

            <div className="grid gap-8 lg:grid-cols-[minmax(0,1.35fr)_minmax(320px,0.8fr)]">
                <Reveal className="overflow-hidden rounded-2xl border border-ink/10 bg-surface">
                    <Gallery key={property.id} property={property} t={t} />

                    <div className="grid gap-4 p-5 sm:grid-cols-3 sm:p-6">
                        <div className="rounded-xl bg-[#d9d5ce] p-4">
                            <p className="text-xs text-muted">{t("landArea")}</p>
                            <p className="mt-2 flex items-center gap-2 font-semibold text-ink">
                                <Ruler size={17} className="text-ochre" />
                                {formatPrice(property.area)} m²
                            </p>
                        </div>

                        <div className="rounded-xl bg-[#d9d5ce] p-4">
                            <p className="text-xs text-muted">{t("zoningLabel")}</p>
                            <p className="mt-2 font-semibold text-ink">{labels.zoning}</p>
                        </div>

                        <div className="rounded-xl bg-[#d9d5ce] p-4">
                            <p className="text-xs text-muted">{t("terrainLabel")}</p>
                            <p className="mt-2 font-semibold text-ink">{labels.terrain}</p>
                        </div>
                    </div>
                </Reveal>

                <Reveal
                    as="aside"
                    delay={120}
                    className="h-fit rounded-2xl border border-ink/10 bg-surface p-5 sm:p-7"
                >
                    <span className="inline-flex items-center gap-2 text-xs font-semibold tracking-[0.12em] text-ochre uppercase">
                        <span className="size-2 rounded-full bg-ochre" />
                        {t("landForSale")}
                    </span>

                    <h1 className="mt-3 font-display text-3xl leading-tight font-medium text-ink sm:text-4xl">
                        {property.title}
                    </h1>

                    <p className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs font-medium text-muted">
                        <span>{format(t("listingNumber"), { id: property.id })}</span>
                        {listedWhen && (
                            <span className="inline-flex items-center gap-1.5">
                                <CalendarDays size={13} className="text-ochre" aria-hidden="true" />
                                {format(t("listedOn"), { when: listedWhen })}
                            </span>
                        )}
                    </p>

                    <p className="mt-4 flex items-center gap-2 text-sm text-muted">
                        <MapPin size={17} className="shrink-0 text-ochre" />
                        {property.address}
                    </p>

                    <div className="mt-6 border-y border-ink/10 py-5">
                        <p className="text-xs text-muted">{t("salePrice")}</p>
                        <p className="mt-1 text-3xl font-bold tracking-[-0.03em] text-coal">
                            {formatPrice(property.price)}
                            <span className="ml-2 text-sm font-semibold tracking-normal text-muted">
                                AZN
                            </span>
                        </p>
                        <p className="mt-2 text-xs text-muted">
                            {formatPrice(
                                Math.round(
                                    property.pricePerSquareMeter ??
                                    property.price / property.area,
                                ),
                            )}{" "}
                            {t("perSquareMeter")}
                        </p>
                    </div>

                    <p className="mt-5 text-sm leading-7 whitespace-pre-line text-muted">
                        {property.description}
                    </p>

                    <div className="mt-6 rounded-xl border border-ink/10 bg-[#d9d5ce] p-4">
                        <p className="text-xs font-semibold text-ink">{t("roadAndUtilities")}</p>

                        <p className="mt-3 flex items-start gap-2 text-sm text-muted">
                            <Route size={16} className="mt-0.5 shrink-0 text-ochre" />
                            {labels.roadAccess}
                        </p>

                        <div className="mt-3 flex flex-wrap gap-2">
                            {labels.utilities.map((utility) => (
                                <span
                                    className="inline-flex items-center gap-1.5 rounded-lg border border-ink/10 bg-surface px-2.5 py-1.5 text-xs text-coal"
                                    key={utility}
                                >
                                    <Check size={13} className="text-ochre" />
                                    {utility}
                                </span>
                            ))}
                        </div>
                    </div>

                    <a
                        className="mt-6 inline-flex w-full items-center justify-center rounded-xl bg-coal px-5 py-3.5 text-sm font-semibold text-white transition hover:bg-coal-dark"
                        href={`tel:${siteInfo.phoneLink}`}
                    >
                        {t("askAboutLand")}
                    </a>
                </Reveal>
            </div>

            <LocationSection property={property} t={t} />
            <SimilarListings property={property} t={t} />
        </article>
    );
}

export default PropertyDetailsPage;
