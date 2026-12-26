import {
    ArrowUpRight,
    LandPlot,
    MapPin,
    Ruler,
    ShieldCheck,
} from "lucide-react";
import { Link } from "react-router-dom";
import { formatPrice } from "../utils/format.js";
import { imageSrcSet, sizedImage } from "../utils/images.js";
import { useI18n } from "../i18n/i18nCore.js";
import { propertyLabels } from "../i18n/listingTranslations.js";
import FavoriteButton from "./FavoriteButton.jsx";

function PropertyCard({ property }) {
    const { t } = useI18n();
    const labels = propertyLabels(t, property);

    const href = `/properties/${property.slug || property.id}`;
    const area = Number(property.area);
    const price = Number(property.price);
    const hasArea = Number.isFinite(area) && area > 0;
    const hasPrice =
        property.price != null &&
        String(property.price).trim() !== "" &&
        Number.isFinite(price) &&
        price >= 0;

    const unitPrice = hasArea && hasPrice ? Math.round(price / area) : NaN;

    return (
        <article
            className="group flex h-full min-w-0 flex-col overflow-hidden rounded-3xl
                border border-[#e8e1d6] bg-white shadow-sm hover:border-[#cab697]
                hover:shadow-xl focus-within:border-[#a48454]
                motion-safe:transition-[translate,border-color,box-shadow]
                motion-safe:duration-300 motion-safe:hover:-translate-y-1"
        >
            <div className="relative bg-[#e9e7dc]">
                <Link
                    to={href}
                    aria-label={`${property.title} · ${t("viewListing")}`}
                    className="relative block overflow-hidden focus-visible:outline-2
                        focus-visible:-outline-offset-4 focus-visible:outline-white"
                >
                    <div className="aspect-[1.4] overflow-hidden">
                        {property.image ? (
                            <img
                                src={sizedImage(property.image, 720)}
                                srcSet={imageSrcSet(property.image, [480, 720, 960])}
                                sizes="(min-width: 1280px) 400px, (min-width: 640px) 50vw, 100vw"
                                alt=""
                                loading="lazy"
                                decoding="async"
                                className="size-full object-cover motion-safe:transition-transform
                                    motion-safe:duration-700 motion-safe:ease-out
                                    motion-safe:group-hover:scale-105"
                            />
                        ) : (
                            <div className="grid size-full place-items-center text-[#9a794f]">
                                <LandPlot size={40} aria-hidden="true" />
                            </div>
                        )}
                    </div>

                    <div className="pointer-events-none absolute inset-0 bg-linear-to-t from-black/75 via-transparent to-black/15" />

                    <div className="absolute left-4 right-16 top-4 flex flex-wrap gap-2">
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-[#191b17]/90 px-3 py-1.5 text-xs font-semibold text-white shadow-sm">
                            <LandPlot size={13} className="text-[#e1c69a]" aria-hidden="true" />
                            {labels.type || t("land")}
                        </span>

                        {property.featured && (
                            <span className="rounded-full bg-[#e1c69a] px-3 py-1.5 text-xs font-semibold text-[#24251e]">
                                {t("featured")}
                            </span>
                        )}
                    </div>

                    {property.address && (
                        <span className="absolute bottom-4 left-4 right-16 flex items-center gap-1.5 text-xs font-medium text-white">
                            <MapPin size={14} className="shrink-0 text-[#e1c69a]" aria-hidden="true" />
                            <span className="truncate">{property.address}</span>
                        </span>
                    )}

                    <span
                        className="absolute bottom-3 right-3 grid size-10 place-items-center
                            rounded-full border border-white/40 bg-black/30 text-white
                            backdrop-blur-sm transition-colors group-hover:border-[#e1c69a]
                            group-hover:bg-[#e1c69a] group-hover:text-[#202119]"
                    >
                        <ArrowUpRight size={18} aria-hidden="true" />
                    </span>
                </Link>

                <FavoriteButton
                    propertyId={property.id}
                    className="!absolute right-3 top-3 z-10"
                />
            </div>

            <div className="flex flex-1 flex-col p-5 sm:p-6">
                <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-[#7b603b]">
                        <span className="size-1.5 rounded-full bg-[#b99561]" aria-hidden="true" />
                        {t("forSale")}
                    </span>

                    {labels.zoning && (
                        <span className="rounded-lg bg-[#f5f3ed] px-2.5 py-1 text-xs font-medium text-[#595a50]">
                            {labels.zoning}
                        </span>
                    )}
                </div>

                <h3 className="mt-3 line-clamp-2 text-lg font-semibold leading-7 tracking-tight text-[#272921]">
                    {property.title}
                </h3>

                <dl className="mb-5 mt-5 grid grid-cols-2 gap-3 rounded-2xl bg-[#f8f7f3] p-3.5">
                    <div className="flex min-w-0 items-start gap-2">
                        <Ruler size={16} className="mt-0.5 shrink-0 text-[#886a3d]" aria-hidden="true" />
                        <div className="min-w-0">
                            <dt className="text-xs text-[#625e53]">{t("totalLandArea")}</dt>
                            <dd className="mt-1 break-words text-sm font-semibold text-[#292b24]">
                                {hasArea ? `${area.toLocaleString("tr-TR")} m²` : "—"}
                            </dd>
                        </div>
                    </div>

                    <div className="min-w-0 text-right">
                        <dt className="text-xs text-[#625e53]">{t("pricePerSquareMeter")}</dt>
                        <dd className="mt-1 break-words text-sm font-semibold text-[#292b24]">
                            {Number.isFinite(unitPrice)
                                ? `${unitPrice.toLocaleString("tr-TR")} AZN`
                                : "—"}
                        </dd>
                    </div>
                </dl>

                {property.verified && (
                    <p className="mb-4 flex items-center gap-1.5 text-xs font-medium text-[#53634a]">
                        <ShieldCheck size={15} aria-hidden="true" />
                        {t("verifiedListing")}
                    </p>
                )}

                <div className="mt-auto flex flex-wrap items-end justify-between gap-3 border-t border-[#eeece5] pt-4">
                    <div className="min-w-0">
                        <p className="text-xs text-[#625e53]">{t("salePrice")}</p>
                        <p className="mt-1 break-words text-xl font-bold tracking-tight text-[#262820] sm:text-2xl">
                            {hasPrice ? formatPrice(price) : "—"}
                            {hasPrice && (
                                <span className="ml-1.5 text-xs font-semibold tracking-normal text-[#625e53]">
                                    AZN
                                </span>
                            )}
                        </p>
                    </div>

                    <Link
                        to={href}
                        className="inline-flex min-h-11 items-center gap-1.5 rounded-xl
                            bg-[#252720] px-3.5 text-xs font-semibold text-white
                            transition-colors hover:bg-[#514132] focus-visible:outline-2
                            focus-visible:outline-offset-2 focus-visible:outline-[#745a42]"
                    >
                        {t("viewListing")}
                        <ArrowUpRight size={15} aria-hidden="true" />
                    </Link>
                </div>
            </div>
        </article>
    );
}

export default PropertyCard;