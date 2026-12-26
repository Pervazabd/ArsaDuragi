
import { Link } from "react-router-dom";
import {
    ArrowUpRight,
    ArrowUp,
    ArrowRight,
    MapPin,
    Phone,
    Mail,
} from "lucide-react";

import Reveal from "../components/Reveal.jsx";
import { useI18n } from "../i18n/i18nCore.js";
import { siteInfo } from "../data/siteInfo.js";
import { privacyContent } from "../i18n/privacyContent.js";

const currentYear = new Date().getFullYear();

function Footer() {
    const { t, language } = useI18n();
    const privacyTitle = (privacyContent[language] ?? privacyContent.az).title;

    const navigation = [
        { label: t("home"), path: "/" },
        { label: t("listings"), path: "/properties" },
        { label: t("aboutNav"), path: "/about" },
    ];

    const contacts = [
        {
            icon: MapPin,
            label: t("footerLocation"),
        },
        {
            icon: Phone,
            label: siteInfo.phone,
            href: `tel:${siteInfo.phoneLink}`,
        },
        {
            icon: Mail,
            label: siteInfo.email,
            href: `mailto:${siteInfo.email}`,
        },
    ];

    const scrollToTop = () => {
        window.scrollTo({
            top: 0,
            behavior: window.matchMedia(
                "(prefers-reduced-motion: reduce)"
            ).matches
                ? "instant"
                : "smooth",
        });
    };

    return (
        <footer
            id="contact"
            className="relative isolate overflow-hidden
            bg-[#191b19] text-white"
        >
            {/* Decorative background */}
            <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 -z-10
                overflow-hidden"
            >
                <div
                    className="absolute -right-40 -top-56
                    h-[520px] w-[520px] rounded-full
                    border border-[#b49a77]/10"
                />

                <div
                    className="absolute -right-24 -top-40
                    h-[400px] w-[400px] rounded-full
                    border border-[#b49a77]/10"
                />

                <div
                    className="absolute -right-8 -top-24
                    h-[280px] w-[280px] rounded-full
                    border border-[#b49a77]/10"
                />

                <div
                    className="absolute -bottom-40 -left-32
                    h-[350px] w-[350px] rounded-full
                    bg-[#b49a77]/5 blur-[100px]"
                />
            </div>

            {/* Golden top border */}
            <div
                className="h-px w-full bg-gradient-to-r
                from-transparent via-[#b49a77]/70 to-transparent"
            />

            <div className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-12">

                {/* Main footer */}
                <Reveal
                    className="grid gap-10 py-10
                    sm:grid-cols-2 sm:py-12
                    lg:grid-cols-[1.3fr_0.75fr_1fr]
                    lg:gap-16"
                >
                    {/* About brand */}
                    <div className="max-w-sm sm:col-span-2 lg:col-span-1">
                        <div className="mb-5 flex items-center gap-3">
                            <span className="h-px w-6 bg-[#b49a77]" />

                            <h2
                                className="text-[11px] font-semibold
                                uppercase tracking-[0.22em]
                                text-[#b49a77]"
                            >
                                Arsa Durağı
                            </h2>
                        </div>

                        <p
                            className="text-sm leading-[1.9]
                            text-white/55"
                        >
                            {t("footerDescription")}
                        </p>

                        <p className="mt-3 text-sm font-medium leading-relaxed text-[#c8af8d]">
                            {t("footerTagline")}
                        </p>

                        <Link
                            to="/properties"
                            onClick={scrollToTop}
                            className="group mt-6 inline-flex
                            items-center gap-3 border-b
                            border-[#b49a77]/40 pb-2
                            text-sm font-medium text-[#c8af8d]
                            transition-colors duration-300
                            hover:border-[#dfc8a7]
                            hover:text-[#dfc8a7]"
                        >
                            {t("listings")}

                            <ArrowUpRight
                                size={16}
                                className="transition-transform
                                duration-300
                                group-hover:-translate-y-0.5
                                group-hover:translate-x-0.5"
                            />
                        </Link>
                    </div>

                    {/* Navigation */}
                    <div>
                        <div className="mb-5 flex items-center gap-3">
                            <span className="h-px w-6 bg-[#b49a77]" />

                            <h2
                                className="text-[11px] font-semibold
                                uppercase tracking-[0.22em]
                                text-[#b49a77]"
                            >
                                {t("footerExplore")}
                            </h2>
                        </div>

                        <nav className="flex flex-col items-start gap-1">
                            {navigation.map((item) => (
                                <Link
                                    key={item.path}
                                    to={item.path}
                                    onClick={scrollToTop}
                                    className="group flex items-center
                                    gap-2 py-2 text-sm text-white/60
                                    transition-all duration-300
                                    hover:translate-x-1
                                    hover:text-[#dfc8a7]"
                                >
                                    <ArrowRight
                                        size={14}
                                        className="text-[#b49a77]
                                        transition-transform duration-300
                                        group-hover:translate-x-0.5"
                                    />

                                    {item.label}
                                </Link>
                            ))}
                        </nav>
                    </div>

                    {/* Contact information */}
                    <div>
                        <div className="mb-5 flex items-center gap-3">
                            <span className="h-px w-6 bg-[#b49a77]" />

                            <h2
                                className="text-[11px] font-semibold
                                uppercase tracking-[0.22em]
                                text-[#b49a77]"
                            >
                                {t("footerContact")}
                            </h2>
                        </div>

                        <div className="flex flex-col gap-3">
                            {contacts.map((item) => {
                                const Icon = item.icon;

                                const content = (
                                    <>
                                        <span
                                            className="grid size-10
                                            shrink-0 place-items-center
                                            rounded-lg border
                                            border-white/10
                                            bg-white/[0.035]
                                            text-[#b49a77]
                                            transition-all duration-300
                                            group-hover:border-[#b49a77]/50
                                            group-hover:bg-[#b49a77]/10"
                                        >
                                            <Icon size={17} strokeWidth={1.6} />
                                        </span>

                                        <span
                                            className="min-w-0 break-words
                                            text-sm leading-relaxed
                                            text-white/60
                                            transition-colors duration-300
                                            group-hover:text-white"
                                        >
                                            {item.label}
                                        </span>
                                    </>
                                );

                                return item.href ? (
                                    <a
                                        key={item.label}
                                        href={item.href}
                                        className="group flex w-fit
                                        items-center gap-3"
                                    >
                                        {content}
                                    </a>
                                ) : (
                                    <div
                                        key={item.label}
                                        className="group flex
                                        items-center gap-3"
                                    >
                                        {content}
                                    </div>
                                );
                            })}
                        </div>
                    </div>
                </Reveal>

                {/* Bottom footer */}
                <div className="border-t border-white/10">
                    <div
                        className="flex flex-wrap items-center
                        justify-between gap-5 py-5 sm:py-6"
                    >
                        {/* Copyright */}
                        <div className="flex items-center gap-3">
                            <span
                                className="size-1.5 rounded-full
                                bg-[#b49a77]"
                            />

                            <span
                                className="text-xs tracking-wide
                                text-white/40"
                            >
                                © {currentYear} Arsa Durağı
                            </span>

                            <Link
                                to="/privacy"
                                className="text-xs tracking-wide text-white/40 underline-offset-4 transition-colors hover:text-[#dfc8a7] hover:underline"
                            >
                                {privacyTitle}
                            </Link>
                        </div>

                        {/* Back to top */}
                        <button
                            type="button"
                            onClick={scrollToTop}
                            aria-label={t("footerTop")}
                            className="group flex items-center gap-3"
                        >
                            <span
                                className="text-xs font-medium
                                text-white/45 transition-colors
                                duration-300
                                group-hover:text-[#dfc8a7]"
                            >
                                {t("footerTop")}
                            </span>

                            <span
                                className="grid size-10 place-items-center
                                rounded-full border
                                border-[#b49a77]/35
                                text-[#b49a77]
                                transition-all duration-300
                                group-hover:-translate-y-1
                                group-hover:border-[#b49a77]
                                group-hover:bg-[#b49a77]
                                group-hover:text-[#191b19]
                                group-active:scale-95"
                            >
                                <ArrowUp size={17} strokeWidth={1.8} />
                            </span>
                        </button>
                    </div>
                </div>
            </div>
        </footer>
    );
}

export default Footer;
