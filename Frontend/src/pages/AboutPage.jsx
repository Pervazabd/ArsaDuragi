
import {
    ArrowRight,
    ArrowUpRight,
    Clock3,
    Compass,
    Camera,
    ExternalLink,
    Mail,
    MapPin,
    Phone,
    ShieldCheck,
    Sparkles,
    Building2,
    Navigation,
} from "lucide-react";

import { Link } from "react-router-dom";
import Reveal from "../components/Reveal.jsx";
import { siteInfo } from "../data/siteInfo.js";
import { useI18n } from "../i18n/i18nCore.js";
import { usePageTitle } from "../utils/usePageTitle.js";

function AboutPage() {
    const { t } = useI18n();
    usePageTitle(t("aboutNav"));

    const mapUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(siteInfo.address)}`;

    const mapEmbedUrl = `https://maps.google.com/maps?q=${encodeURIComponent(siteInfo.address)}&output=embed`;

    const values = [
        {
            icon: MapPin,
            number: "01",
            title: t("aboutValueLocalTitle"),
            description: t("aboutValueLocalBody"),
        },
        {
            icon: ShieldCheck,
            number: "02",
            title: t("aboutValueClearTitle"),
            description: t("aboutValueClearBody"),
        },
        {
            icon: Compass,
            number: "03",
            title: t("aboutValuePersonalTitle"),
            description: t("aboutValuePersonalBody"),
        },
    ];

    const socialLinks = [
        {
            icon: Camera,
            href: siteInfo.instagramUrl,
            label: t("aboutInstagram"),
        },
        {
            icon: ExternalLink,
            href: siteInfo.facebookUrl,
            label: t("aboutFacebook"),
        },
    ].filter((item) => item.href);

    const contacts = [
        {
            icon: Phone,
            label: t("aboutPhone"),
            value: siteInfo.phone,
            href: `tel:${siteInfo.phoneLink}`,
        },
        {
            icon: Mail,
            label: t("aboutEmail"),
            value: siteInfo.email,
            href: `mailto:${siteInfo.email}`,
        },
        {
            icon: Clock3,
            label: t("aboutHours"),
            value: t("aboutHoursValue"),
        },
    ];

    return (
        <main className="overflow-hidden bg-[#f7f5f0] text-[#292725]">

            {/* ANIMATIONS */}
            <style>{`
                @keyframes aboutFadeUp {
                    from {
                        opacity: 0;
                        transform: translateY(12px);
                    }
                    to {
                        opacity: 1;
                        transform: translateY(0);
                    }
                }

                @keyframes aboutFadeRight {
                    from {
                        opacity: 0;
                        transform: translateY(12px);
                    }
                    to {
                        opacity: 1;
                        transform: translateY(0);
                    }
                }

                @keyframes aboutRotate {
                    from {
                        transform: rotate(0deg);
                    }
                    to {
                        transform: rotate(360deg);
                    }
                }

                @keyframes aboutFloat {
                    0%, 100% {
                        transform: translateY(0);
                    }
                    50% {
                        transform: translateY(-10px);
                    }
                }

                @keyframes aboutLine {
                    from {
                        stroke-dashoffset: 500;
                    }
                    to {
                        stroke-dashoffset: 0;
                    }
                }

                .about-fade-up {
                    animation: aboutFadeUp 0.6s
                    cubic-bezier(.22,1,.36,1) both;
                }

                .about-fade-right {
                    animation: aboutFadeRight 0.6s
                    cubic-bezier(.22,1,.36,1) both;
                }

                .about-rotate {
                    animation: aboutRotate 50s linear infinite;
                }

                .about-float {
                    animation: none; /* the endless floating was removed: calmer page */
                }

                .about-map-line {
                    stroke-dasharray: 500;
                    animation: aboutLine 3s ease-out both;
                }

                @media (prefers-reduced-motion: reduce) {
                    .about-fade-up,
                    .about-fade-right,
                    .about-rotate,
                    .about-float,
                    .about-map-line {
                        animation: none !important;
                    }
                }
            `}</style>

            {/* HERO SECTION */}
            <section className="relative isolate overflow-hidden
                bg-[#191b19] text-white"
            >
                {/* Background decoration */}
                <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 -z-10"
                >
                    <div className="absolute -right-40 -top-40
                        size-[600px] rounded-full
                        bg-[#b49a77]/5 blur-[130px]"
                    />

                    <div className="absolute -bottom-48 -left-40
                        size-[450px] rounded-full
                        bg-[#53664e]/10 blur-[100px]"
                    />

                    <div className="absolute inset-0 opacity-[0.035]"
                        style={{
                            backgroundImage: `
                                linear-gradient(#ffffff 1px, transparent 1px),
                                linear-gradient(90deg, #ffffff 1px, transparent 1px)
                            `,
                            backgroundSize: "55px 55px",
                        }}
                    />
                </div>

                <div className="mx-auto grid max-w-7xl items-center
                    gap-10 px-5 py-16 sm:px-8 sm:py-20
                    lg:grid-cols-[1.1fr_0.9fr] lg:px-12 lg:py-28"
                >
                    {/* Hero text */}
                    <div className="relative z-10">
                        <div className="about-fade-up mb-6
                            flex items-center gap-3"
                        >
                            <span className="h-px w-9 bg-[#b49a77]" />

                            <span className="text-[11px] font-semibold
                                uppercase tracking-[0.3em] text-[#c8af8d]"
                            >
                                {t("aboutEyebrow")}
                            </span>
                        </div>

                        <h1
                            className="about-fade-up max-w-[760px]
                            font-display text-[42px] font-medium
                            leading-[1.12] tracking-tight
                            sm:text-6xl lg:text-[72px]"
                            style={{ animationDelay: "100ms" }}
                        >
                            {t("aboutTitle")}
                        </h1>

                        <p
                            className="about-fade-up mt-6 max-w-xl
                            text-sm leading-[1.9] text-white/60
                            sm:text-base"
                            style={{ animationDelay: "200ms" }}
                        >
                            {t("aboutIntro")}
                        </p>

                        <div
                            className="about-fade-up mt-9 flex flex-wrap gap-3"
                            style={{ animationDelay: "300ms" }}
                        >
                            <Link
                                to="/properties"
                                className="group inline-flex min-h-[54px]
                                items-center justify-center gap-4
                                rounded-lg bg-[#c5a475] px-6 py-3
                                text-sm font-semibold text-[#191b19]
                                transition-all duration-300
                                hover:-translate-y-1
                                hover:bg-[#dfc29a]
                                hover:shadow-lg hover:shadow-black/20
                                active:scale-[0.97]"
                            >
                                {t("aboutBrowseListings")}

                                <ArrowUpRight
                                    size={19}
                                    className="transition-transform
                                    duration-300
                                    group-hover:-translate-y-0.5
                                    group-hover:translate-x-0.5"
                                />
                            </Link>

                            <Link
                                to="/contact"
                                className="group inline-flex min-h-[54px]
                                items-center justify-center gap-3
                                rounded-lg border border-white/15
                                px-6 py-3 text-sm font-medium
                                text-white/80 transition-all
                                duration-300 hover:border-[#c5a475]/60
                                hover:bg-white/5 hover:text-white"
                            >
                                <Phone size={17} />

                                {t("aboutContactTitle")}
                            </Link>
                        </div>
                    </div>

                    {/* Custom land illustration */}
                    <div
                        className="about-fade-right relative mx-auto
                        hidden aspect-square w-full max-w-[430px]
                        items-center justify-center lg:flex"
                        style={{ animationDelay: "200ms" }}
                        aria-hidden="true"
                    >
                        <div className="about-rotate absolute inset-0
                            rounded-full border border-dashed
                            border-[#b49a77]/20"
                        />

                        <div className="absolute inset-5 rounded-full
                            border border-[#b49a77]/15"
                        />

                        <div className="absolute inset-12 rounded-full
                            border border-[#b49a77]/10"
                        />

                        {/* Topographic SVG */}
                        <svg
                            viewBox="0 0 400 400"
                            fill="none"
                            className="absolute inset-0 size-full"
                        >
                            <defs>
                                <linearGradient
                                    id="aboutLandGradient"
                                    x1="0%"
                                    y1="0%"
                                    x2="100%"
                                    y2="100%"
                                >
                                    <stop
                                        offset="0%"
                                        stopColor="#d7bb91"
                                        stopOpacity=".16"
                                    />
                                    <stop
                                        offset="100%"
                                        stopColor="#b49a77"
                                        stopOpacity=".015"
                                    />
                                </linearGradient>
                            </defs>

                            <g
                                stroke="#b49a77"
                                strokeWidth=".9"
                                strokeOpacity=".25"
                            >
                                {[0, 1, 2, 3, 4, 5].map((item) => (
                                    <path
                                        key={item}
                                        className="about-map-line"
                                        style={{
                                            animationDelay: `${item * 160}ms`,
                                        }}
                                        d="M65 155 C25 100 110 40 180 70 C250 20 350 95 325 170 C390 235 295 340 210 310 C130 365 30 270 65 155Z"
                                        transform={`translate(${item * 14} ${item * 14}) scale(${1 - item * 0.07})`}
                                    />
                                ))}
                            </g>

                            {/* Land plots */}
                            <g
                                stroke="#c5a475"
                                strokeWidth="1.4"
                                fill="url(#aboutLandGradient)"
                            >
                                <path d="M85 135 L195 85 L305 150 L195 205Z" />

                                <path d="M85 135 L85 202 L195 270 L195 205Z" />

                                <path d="M195 205 L305 150 L305 215 L195 270Z" />

                                <path d="M140 110 L250 177 L250 242" />

                                <path d="M140 170 L250 117" />
                            </g>

                            <g stroke="#c5a475" strokeOpacity=".35">
                                <path d="M200 20 V55" />
                                <path d="M200 345 V380" />
                                <path d="M20 200 H55" />
                                <path d="M345 200 H380" />
                            </g>

                            <circle
                                cx="195"
                                cy="205"
                                r="5"
                                fill="#c5a475"
                            />

                            <circle
                                cx="195"
                                cy="205"
                                r="12"
                                stroke="#c5a475"
                                strokeOpacity=".4"
                            />
                        </svg>

                        {/* Brand plate */}
                        <div className="about-float absolute bottom-8
                            right-0 rounded-xl border
                            border-[#b49a77]/25 bg-[#232723]/90
                            px-5 py-4 shadow-xl backdrop-blur-xl"
                        >
                            <div className="flex items-center gap-3">
                                <div className="grid size-10 place-items-center
                                    rounded-lg bg-[#c5a475]/10 text-[#c5a475]"
                                >
                                    <Building2 size={21} />
                                </div>

                                <div>
                                    <p className="text-[10px] uppercase
                                        tracking-[0.25em] text-[#b49a77]"
                                    >
                                        ARSA
                                    </p>

                                    <p className="mt-1 text-sm
                                        font-semibold tracking-widest"
                                    >
                                        DURAĞI
                                    </p>
                                </div>
                            </div>
                        </div>

                        <Compass
                            size={32}
                            strokeWidth={1}
                            className="absolute left-8 top-8 text-[#b49a77]/70"
                        />
                    </div>
                </div>

                <div className="h-px bg-gradient-to-r
                    from-transparent via-[#b49a77]/60 to-transparent"
                />
            </section>

            {/* COMPANY STORY */}
            <section className="mx-auto max-w-7xl
                px-5 py-14 sm:px-8 sm:py-20 lg:px-12 lg:py-24"
            >
                <div className="grid items-stretch gap-10
                    lg:grid-cols-[1.05fr_0.95fr] lg:gap-16"
                >
                    {/* Story text */}
                    <Reveal className="flex flex-col justify-center">
                        <div className="mb-5 flex items-center gap-3">
                            <span className="h-px w-8 bg-[#b49a77]" />

                            <p className="text-[11px] font-semibold
                                uppercase tracking-[0.24em] text-[#9a794f]"
                            >
                                {t("aboutStoryLabel")}
                            </p>
                        </div>

                        <h2 className="max-w-xl font-display
                            text-3xl font-medium leading-tight
                            tracking-tight sm:text-4xl lg:text-5xl"
                        >
                            {t("aboutStoryTitle")}
                        </h2>

                        <p className="mt-6 max-w-xl text-sm
                            leading-[1.9] text-[#77736c] sm:text-base"
                        >
                            {t("aboutStoryBody")}
                        </p>

                        <div className="mt-8 flex items-center gap-4">
                            <span className="grid size-12 place-items-center
                                rounded-full border border-[#b49a77]/40
                                font-display text-xl text-[#9a794f]"
                            >
                                A
                            </span>

                            <div>
                                <p className="text-sm font-semibold">
                                    Arsa Durağı
                                </p>

                                <p className="mt-1 text-xs text-[#9a794f]">
                                    {t("footerTagline")}
                                </p>
                            </div>
                        </div>
                    </Reveal>

                    {/* Mission card */}
                    <Reveal
                        delay={150}
                        className="group relative isolate overflow-hidden
                        rounded-[24px] bg-[#eae5da] p-7
                        sm:p-10 lg:p-12"
                    >
                        <div
                            aria-hidden="true"
                            className="absolute -right-20 -top-20 -z-10
                            size-64 rounded-full border
                            border-[#b49a77]/25
                            transition-transform duration-700
                            group-hover:scale-125"
                        />

                        <div
                            aria-hidden="true"
                            className="absolute -right-8 -top-8 -z-10
                            size-40 rounded-full
                            border border-[#b49a77]/25"
                        />

                        <div className="mb-8 flex items-center
                            justify-between"
                        >
                            <span className="grid size-14 place-items-center
                                rounded-2xl border border-[#b49a77]/25
                                bg-white/60 text-[#9a794f]"
                            >
                                <Sparkles size={25} strokeWidth={1.5} />
                            </span>

                            <span className="font-display text-5xl
                                text-[#b49a77]/35"
                            >
                                01
                            </span>
                        </div>

                        <p className="text-[11px] font-semibold
                            uppercase tracking-[0.23em] text-[#9a794f]"
                        >
                            {t("aboutMissionLabel")}
                        </p>

                        <h3 className="mt-4 font-display text-2xl
                            font-medium leading-snug sm:text-3xl"
                        >
                            {t("aboutMissionTitle")}
                        </h3>

                        <p className="mt-5 text-sm leading-[1.85]
                            text-[#777168] sm:text-base"
                        >
                            {t("aboutMissionBody")}
                        </p>

                        <div className="mt-8 h-px w-12 bg-[#b49a77]
                            transition-all duration-700
                            group-hover:w-full"
                        />
                    </Reveal>
                </div>
            </section>

            {/* COMPANY VALUES */}
            <section className="relative isolate overflow-hidden
                border-y border-[#e7e2d8] bg-[#efede6]"
            >
                <div className="mx-auto max-w-7xl
                    px-5 py-14 sm:px-8 sm:py-20 lg:px-12"
                >
                    <Reveal className="mb-9 flex flex-col
                        items-center text-center sm:mb-12"
                    >
                        <span className="mb-5 h-8 w-px bg-[#b49a77]" />

                        <p className="text-[11px] font-semibold
                            uppercase tracking-[0.25em] text-[#9a794f]"
                        >
                            Arsa Durağı
                        </p>

                        <h2 className="mt-4 font-display text-3xl
                            font-medium tracking-tight sm:text-4xl
                            lg:text-5xl"
                        >
                            {t("aboutValuesLabel")}
                        </h2>
                    </Reveal>

                    <div className="grid gap-4 md:grid-cols-3 lg:gap-6">
                        {values.map(
                            ({ icon: Icon, number, title, description }, index) => (
                                <Reveal
                                    key={number}
                                    delay={index * 60}
                                    className="group relative h-full
                                    overflow-hidden rounded-[20px]
                                    border border-[#e2ddd3] bg-[#faf9f6]
                                    p-6 transition-all duration-500
                                    hover:-translate-y-2
                                    hover:border-[#b49a77]/70
                                    hover:shadow-xl hover:shadow-[#827253]/10
                                    sm:p-8"
                                >
                                    <div className="mb-8 flex items-center
                                        justify-between"
                                    >
                                        <div className="grid size-[54px]
                                            place-items-center rounded-2xl
                                            bg-[#ece6da] text-[#9a794f]
                                            transition-all duration-500
                                            group-hover:rotate-[-6deg]
                                            group-hover:bg-[#b49a77]
                                            group-hover:text-white"
                                        >
                                            <Icon size={25} strokeWidth={1.5} />
                                        </div>

                                        <span className="font-display
                                            text-4xl text-[#ded8cb]
                                            transition-colors duration-500
                                            group-hover:text-[#b49a77]/60"
                                        >
                                            {number}
                                        </span>
                                    </div>

                                    <h3 className="text-lg font-semibold
                                        tracking-tight"
                                    >
                                        {title}
                                    </h3>

                                    <p className="mt-3 text-sm
                                        leading-[1.8] text-[#827c72]"
                                    >
                                        {description}
                                    </p>

                                    <div className="mt-8 flex items-center gap-2">
                                        <span className="h-px w-8 bg-[#b49a77]
                                            transition-all duration-500
                                            group-hover:w-16"
                                        />

                                        <ArrowUpRight
                                            size={15}
                                            className="text-[#b49a77]
                                            transition-transform duration-500
                                            group-hover:-translate-y-1
                                            group-hover:translate-x-1"
                                        />
                                    </div>
                                </Reveal>
                            )
                        )}
                    </div>
                </div>
            </section>

            {/* CONTACT AND LOCATION */}
            <section className="mx-auto max-w-7xl
                px-5 py-14 sm:px-8 sm:py-20 lg:px-12 lg:py-24"
            >
                <div className="grid items-start gap-10
                    lg:grid-cols-[0.8fr_1.2fr] lg:gap-14"
                >
                    {/* Contact information */}
                    <Reveal className="flex flex-col">
                        <div className="flex items-center gap-3">
                            <span className="h-px w-8 bg-[#b49a77]" />

                            <p className="text-[11px] font-semibold
                                uppercase tracking-[0.23em] text-[#9a794f]"
                            >
                                {t("aboutReachTitle")}
                            </p>
                        </div>

                        <h2 className="mt-5 font-display text-3xl
                            font-medium leading-tight sm:text-4xl
                            lg:text-5xl"
                        >
                            {t("aboutMapTitle")}
                        </h2>

                        <p className="mt-5 text-sm leading-[1.8]
                            text-[#827c72] sm:text-base"
                        >
                            {t("aboutMapDescription")}
                        </p>

                        <div className="mt-8 space-y-3">
                            {contacts.map(
                                ({ icon: Icon, label, value, href }, index) => {
                                    const content = (
                                        <>
                                            <span className="grid size-11
                                                shrink-0 place-items-center
                                                rounded-xl bg-[#eee9df]
                                                text-[#9a794f]
                                                transition-all duration-300
                                                group-hover:bg-[#b49a77]
                                                group-hover:text-white"
                                            >
                                                <Icon
                                                    size={19}
                                                    strokeWidth={1.7}
                                                />
                                            </span>

                                            <span className="min-w-0 flex-1">
                                                <span className="block text-xs
                                                    text-[#9a9489]"
                                                >
                                                    {label}
                                                </span>

                                                <span className="mt-1 block
                                                    break-words text-sm
                                                    font-semibold text-[#393b34]"
                                                >
                                                    {value}
                                                </span>
                                            </span>

                                            {href && (
                                                <ArrowUpRight
                                                    size={16}
                                                    className="shrink-0
                                                    text-[#b49a77]
                                                    transition-transform
                                                    duration-300
                                                    group-hover:translate-x-0.5
                                                    group-hover:-translate-y-0.5"
                                                />
                                            )}
                                        </>
                                    );

                                    const className = `
                                        group flex items-center gap-4
                                        rounded-xl border border-[#e6e2d9]
                                        bg-white/65 p-4
                                        transition-all duration-300
                                        hover:border-[#b49a77]/50
                                        hover:bg-white
                                    `;

                                    return (
                                        <Reveal
                                            key={label}
                                            delay={index * 50}
                                        >
                                            {href ? (
                                                <a
                                                    href={href}
                                                    className={className}
                                                >
                                                    {content}
                                                </a>
                                            ) : (
                                                <div className={className}>
                                                    {content}
                                                </div>
                                            )}
                                        </Reveal>
                                    );
                                }
                            )}
                        </div>

                        {/* Social links */}
                        {socialLinks.length > 0 && (
                            <div className="mt-8 border-t
                                border-[#e4dfd5] pt-6"
                            >
                                <h3 className="text-[11px] font-semibold
                                    uppercase tracking-[0.2em] text-[#9a794f]"
                                >
                                    {t("aboutFollowTitle")}
                                </h3>

                                <div className="mt-4 flex flex-wrap gap-3">
                                    {socialLinks.map(
                                        ({ icon: Icon, href, label }) => (
                                            <a
                                                key={href}
                                                href={href}
                                                target="_blank"
                                                rel="noopener noreferrer"
                                                aria-label={label}
                                                className="group inline-flex
                                                min-h-11 items-center gap-2
                                                rounded-lg border
                                                border-[#dcd5c8] px-4 py-3
                                                text-xs font-medium
                                                text-[#746c5f]
                                                transition-all duration-300
                                                hover:-translate-y-1
                                                hover:border-[#b49a77]
                                                hover:bg-[#b49a77]
                                                hover:text-white"
                                            >
                                                <Icon size={17} />

                                                {label}

                                                <ArrowUpRight size={13} />
                                            </a>
                                        )
                                    )}
                                </div>
                            </div>
                        )}
                    </Reveal>

                    {/* Google Maps */}
                    <Reveal
                        delay={180}
                        className="overflow-hidden rounded-[24px]
                        border border-[#e0dbd0] bg-white
                        shadow-xl shadow-[#30271c]/5"
                    >
                        {/* Map header */}
                        <div className="flex items-center
                            justify-between gap-3 border-b
                            border-[#eeeae1] p-5"
                        >
                            <div className="flex items-center gap-3">
                                <div className="grid size-10 place-items-center
                                    rounded-xl bg-[#f0ebe1] text-[#9a794f]"
                                >
                                    <Navigation size={18} />
                                </div>

                                <div>
                                    <p className="text-sm font-semibold">
                                        Arsa Durağı
                                    </p>

                                    <p className="mt-1 text-xs
                                        text-[#999287]"
                                    >
                                        {t("aboutReachTitle")}
                                    </p>
                                </div>
                            </div>

                            <a
                                href={mapUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                aria-label={t("aboutOpenMap")}
                                className="grid size-10 shrink-0
                                place-items-center rounded-full
                                border border-[#e4ded2]
                                text-[#9a794f]
                                transition-all duration-300
                                hover:bg-[#b49a77] hover:text-white"
                            >
                                <ArrowUpRight size={19} />
                            </a>
                        </div>

                        {/* Map iframe */}
                        <div className="relative overflow-hidden
                            bg-[#e8e6dd]"
                        >
                            <iframe
                                title={t("aboutMapFrame")}
                                src={mapEmbedUrl}
                                loading="lazy"
                                referrerPolicy="no-referrer-when-downgrade"
                                className="block h-[320px] w-full
                                border-0 sm:h-[420px] lg:h-[450px]"
                            />
                        </div>

                        {/* Map address */}
                        <div className="flex flex-col gap-5
                            p-5 sm:flex-row sm:items-center
                            sm:justify-between sm:p-6"
                        >
                            <div className="flex min-w-0 items-center gap-3">
                                <div className="grid size-11 shrink-0
                                    place-items-center rounded-xl
                                    bg-[#f0ebe1] text-[#9a794f]"
                                >
                                    <MapPin size={21} />
                                </div>

                                <div className="min-w-0">
                                    <p className="break-words
                                        text-sm font-semibold"
                                    >
                                        {siteInfo.address}
                                    </p>

                                    <p className="mt-1 text-xs
                                        leading-relaxed text-[#999287]"
                                    >
                                        {t("aboutReachBody")}
                                    </p>
                                </div>
                            </div>

                            <a
                                href={mapUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="group inline-flex min-h-11
                                shrink-0 items-center justify-center gap-3
                                rounded-lg bg-[#252c24]
                                px-5 py-3 text-xs font-semibold
                                text-white transition-all duration-300
                                hover:bg-[#b49a77] hover:text-[#191b19]"
                            >
                                {t("aboutOpenMap")}

                                <ArrowUpRight
                                    size={15}
                                    className="transition-transform
                                    group-hover:translate-x-0.5
                                    group-hover:-translate-y-0.5"
                                />
                            </a>
                        </div>
                    </Reveal>
                </div>
            </section>

            {/* FINAL CTA */}
            <section className="mx-auto max-w-7xl
                px-5 pb-14 sm:px-8 sm:pb-20 lg:px-12"
            >
                <Reveal
                    className="relative isolate overflow-hidden
                    rounded-[24px] bg-[#202720]
                    px-7 py-10 text-white sm:px-12 sm:py-14"
                >
                    <div
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-0 -z-10"
                    >
                        <div className="absolute -right-24 -top-48
                            size-[460px] rounded-full
                            border border-[#b49a77]/15"
                        />

                        <div className="absolute -right-10 -top-32
                            size-[340px] rounded-full
                            border border-[#b49a77]/15"
                        />

                        <div className="absolute right-8 -top-16
                            size-[220px] rounded-full
                            border border-[#b49a77]/10"
                        />

                        <div className="absolute bottom-0 left-0
                            size-[200px] bg-[#b49a77]/5 blur-[70px]"
                        />
                    </div>

                    <div className="flex flex-col items-start
                        justify-between gap-8 lg:flex-row lg:items-center"
                    >
                        <div>
                            <div className="mb-5 flex items-center gap-3">
                                <span className="h-px w-7 bg-[#c5a475]" />

                                <span className="text-[11px] font-semibold
                                    uppercase tracking-[0.24em]
                                    text-[#c5a475]"
                                >
                                    Arsa Durağı
                                </span>
                            </div>

                            <h2 className="font-display text-3xl
                                font-medium leading-tight
                                sm:text-4xl"
                            >
                                {t("aboutContactTitle")}
                            </h2>

                            <p className="mt-4 max-w-xl text-sm
                                leading-[1.8] text-white/55"
                            >
                                {t("aboutContactBody")}
                            </p>
                        </div>

                        <Link
                            to="/contact"
                            className="group inline-flex min-h-[56px]
                            w-full shrink-0 items-center justify-center
                            gap-6 rounded-lg bg-[#c5a475]
                            px-7 py-4 text-sm font-semibold
                            text-[#191b19] transition-all duration-300
                            hover:-translate-y-1 hover:bg-[#dfc29a]
                            active:scale-[0.97] sm:w-auto"
                        >
                            {t("contact")}

                            <ArrowRight
                                size={19}
                                className="transition-transform
                                duration-300 group-hover:translate-x-1"
                            />
                        </Link>
                    </div>
                </Reveal>
            </section>
        </main>
    );
}

export default AboutPage;
