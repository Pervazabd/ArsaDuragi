
import { useEffect, useRef, useState } from "react";
import {
    Link,
    NavLink,
    useLocation,
    useNavigate,
} from "react-router-dom";

import DropdownSelect from "../components/DropdownSelect.jsx";
import { getSession, logout as apiLogout } from "../services/api";
import logo from "../assets/arsa-duragi-logo.png";
import { languages, useI18n } from "../i18n/i18nCore.js";

import {
    ArrowUpRight,
    ArrowRight,
    ChevronDown,
    Heart,
    House,
    Building2,
    Phone,
    LogIn,
    LogOut,
    UserRound,
    ShieldCheck,
    Menu,
    X,
    Info,
} from "lucide-react";

function Navbar() {
    const { language, setLanguage, t } = useI18n();

    const [menuOpen, setMenuOpen] = useState(false);
    const [profileOpen, setProfileOpen] = useState(false);
    const [scrolled, setScrolled] = useState(false);
    const [session, setSession] = useState(() => getSession());

    const profileRef = useRef(null);
    const profileButtonRef = useRef(null);
    const mobileButtonRef = useRef(null);
    const mobilePanelRef = useRef(null);

    const navigate = useNavigate();
    const { pathname } = useLocation();

    const displayName =
        session?.fullName || session?.email || t("user");

    const initials = displayName
        .trim()
        .split(/\s+/)
        .slice(0, 2)
        .map((name) => name[0])
        .join("")
        .toUpperCase();

    const isAdmin = session?.roles?.some(
        (role) => String(role).toLowerCase() === "admin"
    );

    const navigation = [
        {
            label: t("home"),
            href: "/",
            icon: House,
        },
        {
            label: t("listings"),
            href: "/properties",
            icon: Building2,
        },
        {
            label: t("contact"),
            href: "/contact",
            icon: Phone,
        },
        {
            label: t("aboutNav"),
            href: "/about",
            icon: Info,
        },
    ];

    const accountLinks = [
        {
            label: t("user"),
            href: "/profile",
            icon: UserRound,
        },
        {
            label: t("favorites"),
            href: "/favorites",
            icon: Heart,
        },
        ...(isAdmin
            ? [
                {
                    label: "Admin Panel",
                    href: "/admin",
                    icon: ShieldCheck,
                },
            ]
            : []),
    ];

    // SESSION SYNCHRONIZATION

    useEffect(() => {
        const updateSession = () => {
            const currentSession = getSession();

            setSession(currentSession);

            if (!currentSession) {
                setProfileOpen(false);
            }
        };

        window.addEventListener(
            "arsaDuragi:sessionChanged",
            updateSession
        );

        window.addEventListener("storage", updateSession);

        return () => {
            window.removeEventListener(
                "arsaDuragi:sessionChanged",
                updateSession
            );

            window.removeEventListener(
                "storage",
                updateSession
            );
        };
    }, []);

    // SCROLL ANIMATION

    useEffect(() => {
        const handleScroll = () => {
            setScrolled(window.scrollY > 20);
        };

        handleScroll();

        window.addEventListener("scroll", handleScroll, {
            passive: true,
        });

        return () => {
            window.removeEventListener("scroll", handleScroll);
        };
    }, []);

    // CLOSE MENUS ON ROUTE CHANGE (adjusted during render, as React recommends, instead of in an effect)

    const [menuPathname, setMenuPathname] = useState(pathname);
    if (menuPathname !== pathname) {
        setMenuPathname(pathname);
        setMenuOpen(false);
        setProfileOpen(false);
    }

    // OUTSIDE CLICK

    useEffect(() => {
        const handleOutsideClick = (event) => {
            if (
                profileRef.current &&
                !profileRef.current.contains(event.target)
            ) {
                setProfileOpen(false);
            }
        };

        document.addEventListener(
            "pointerdown",
            handleOutsideClick
        );

        return () => {
            document.removeEventListener(
                "pointerdown",
                handleOutsideClick
            );
        };
    }, []);

    // ESCAPE KEY

    useEffect(() => {
        const handleEscape = (event) => {
            if (event.key !== "Escape") return;

            if (profileOpen) {
                setProfileOpen(false);
                profileButtonRef.current?.focus();
            }

            if (menuOpen) {
                setMenuOpen(false);
                mobileButtonRef.current?.focus();
            }
        };

        document.addEventListener("keydown", handleEscape);

        return () => {
            document.removeEventListener(
                "keydown",
                handleEscape
            );
        };
    }, [profileOpen, menuOpen]);

    // MOBILE BODY SCROLL LOCK

    useEffect(() => {
        if (!menuOpen) return;

        // The page scrolls on <html> (index.css sets overflow-y: scroll there), so that is what must be locked;
        // scrollbar-gutter: stable keeps the scrollbar's space, so nothing shifts while the menu is open.
        const root = document.documentElement;
        const previousOverflow = root.style.overflow;

        root.style.overflow = "hidden";

        return () => {
            root.style.overflow = previousOverflow;
        };
    }, [menuOpen]);

    // MOBILE MENU KEYBOARD FOCUS

    useEffect(() => {
        if (!menuOpen) return;

        const panel = mobilePanelRef.current;

        panel?.querySelector("button")?.focus();

        const handleTab = (event) => {
            if (event.key !== "Tab" || !panel) return;

            const elements = panel.querySelectorAll(
                'a[href], button:not([disabled]), [tabindex="0"]'
            );

            const first = elements[0];
            const last = elements[elements.length - 1];

            if (!first || !last) return;

            if (
                event.shiftKey &&
                document.activeElement === first
            ) {
                event.preventDefault();
                last.focus();
            } else if (
                !event.shiftKey &&
                document.activeElement === last
            ) {
                event.preventDefault();
                first.focus();
            }
        };

        document.addEventListener("keydown", handleTab);

        return () => {
            document.removeEventListener("keydown", handleTab);
        };
    }, [menuOpen]);

    // RESPONSIVE RESIZE

    useEffect(() => {
        const media = window.matchMedia(
            "(min-width: 1024px)"
        );

        const handleResize = (event) => {
            if (event.matches) {
                setMenuOpen(false);
            }

            setProfileOpen(false);
        };

        media.addEventListener("change", handleResize);

        return () => {
            media.removeEventListener("change", handleResize);
        };
    }, []);

    const closeMenus = () => {
        setMenuOpen(false);
        setProfileOpen(false);
    };

    const toggleProfile = () => {
        setMenuOpen(false);
        setProfileOpen((previous) => !previous);
    };

    const toggleMobileMenu = () => {
        setProfileOpen(false);
        setMenuOpen((previous) => !previous);
    };

    const closeMobileMenu = () => {
        closeMenus();
        mobileButtonRef.current?.focus();
    };

    const handleLogout = async () => {
        closeMenus();

        try {
            await apiLogout();
            setSession(null);
            navigate("/");
        } catch (error) {
            console.error("Logout error:", error);
            setSession(getSession());
        }
    };

    return (
        <>
            {/* ================= MAIN NAVBAR ================= */}

            <header
                className="
                    sticky top-0 z-50
                    w-full overflow-visible
                "
            >
                {/* Only the look changes on scroll, never the height: the header is sticky (part of the
                    page flow), so a height change would push the whole page up and down. */}
                <nav
                    aria-label={t("explore")}
                    className={`
                        relative flex w-full
                        items-center justify-between
                        gap-2 overflow-visible
                        border-b border-white/10
                        px-3 sm:gap-4 sm:px-8
                        xl:px-12 2xl:px-16
                        h-[74px] lg:h-[84px]
                        transition-[background-color,box-shadow] duration-500
                        ${scrolled
                            ? "bg-[#111310]/95 shadow-2xl shadow-black/20 backdrop-blur-2xl"
                            : "bg-[#171a16] shadow-lg shadow-black/10"
                        }
                    `}
                >
                    {/* ================= LOGO ================= */}

                    <Link
                        to="/"
                        onClick={closeMenus}
                        className="
                            group flex h-full
                            shrink-0 items-center
                        "
                    >
                        <img
                            src={logo}
                            alt="Arsa Durağı"
                            className="
                                h-[56px] w-[88px]
                                object-contain
                                transition-transform duration-500
                                group-hover:scale-105
                                min-[400px]:w-[105px]
                                sm:h-[64px] sm:w-[150px]
                                lg:w-[130px]
                                xl:w-[150px]
                            "
                        />
                    </Link>

                    {/* ================= DESKTOP NAVIGATION ================= */}

                    <div
                        className="
                            hidden items-center gap-1
                            rounded-full
                            border border-white/[0.06]
                            bg-white/[0.025]
                            p-1.5 lg:flex
                        "
                    >
                        {navigation.map((item) => {
                            const Icon = item.icon;

                            return (
                                <NavLink
                                    key={item.href}
                                    to={item.href}
                                    end={item.href === "/"}
                                    onClick={closeMenus}
                                    className={({ isActive }) => `
                                        group relative flex
                                        items-center gap-2
                                        rounded-full
                                        px-3 py-3
                                        text-[13px] font-medium
                                        whitespace-nowrap
                                        transition-all duration-300
                                        xl:px-5
                                        ${isActive
                                            ? "bg-[#cfb183] text-[#171a16] shadow-md"
                                            : "text-white/55 hover:bg-white/[0.05] hover:text-white"
                                        }
                                    `}
                                >
                                    <Icon
                                        size={16}
                                        strokeWidth={1.8}
                                    />

                                    {item.label}
                                </NavLink>
                            );
                        })}
                    </div>

                    {/* ================= RIGHT ACTIONS ================= */}

                    <div
                        className="
                            flex shrink-0 items-center
                            gap-2 sm:gap-3
                        "
                    >
                        {/* LANGUAGE SELECTOR */}

                        <DropdownSelect
                            className="
                                w-[76px] shrink-0
                                sm:w-[90px]
                            "
                            variant="navbar"
                            ariaLabel={t("language")}
                            value={language}
                            onChange={(value) => {
                                setProfileOpen(false);
                                setLanguage(value);
                            }}
                            options={languages}
                        />

                        <div
                            className="
                                hidden h-7 w-px
                                bg-white/10 lg:block
                            "
                        />

                        {/* ================= AUTHENTICATED USER ================= */}

                        {session ? (
                            <div
                                className="
                                    flex shrink-0 items-center
                                    gap-2 lg:gap-3
                                "
                            >
                                {/* DESKTOP FAVORITES */}

                                <NavLink
                                    to="/favorites"
                                    aria-label={t("favorites")}
                                    title={t("favorites")}
                                    onClick={closeMenus}
                                    className={({ isActive }) => `
                                        hidden size-11 shrink-0
                                        place-items-center
                                        rounded-full border
                                        transition-all duration-300
                                        lg:grid
                                        ${isActive
                                            ? "border-[#cfb183]/40 bg-[#cfb183]/10 text-[#cfb183]"
                                            : "border-white/10 text-white/60 hover:border-[#cfb183]/40 hover:text-[#cfb183]"
                                        }
                                    `}
                                >
                                    <Heart
                                        size={19}
                                        strokeWidth={1.7}
                                    />
                                </NavLink>

                                {/* ================= PROFILE DROPDOWN ================= */}

                                <div
                                    ref={profileRef}
                                    className="relative shrink-0"
                                >
                                    <button
                                        ref={profileButtonRef}
                                        type="button"
                                        aria-label={t("user")}
                                        aria-expanded={profileOpen}
                                        aria-controls="account-dropdown"
                                        onClick={toggleProfile}
                                        className={`
                                            flex size-10 shrink-0
                                            items-center justify-center
                                            rounded-full border
                                            transition-all duration-300
                                            active:scale-95
                                            sm:size-11
                                            lg:h-auto lg:w-auto
                                            lg:gap-3
                                            lg:py-1.5 lg:pl-1.5 lg:pr-3
                                            ${profileOpen
                                                ? "border-[#cfb183]/40 bg-white/[0.07]"
                                                : "border-white/10 bg-white/[0.03] hover:bg-white/[0.07]"
                                            }
                                        `}
                                    >
                                        {/* AVATAR */}

                                        <span
                                            className="
                                                grid size-8 shrink-0
                                                place-items-center
                                                rounded-full
                                                bg-gradient-to-br
                                                from-[#ead7b4]
                                                to-[#ad8754]
                                                text-xs font-bold
                                                text-[#211d16]
                                                ring-2 ring-[#cfb183]/10
                                                sm:size-9
                                            "
                                        >
                                            {initials || (
                                                <UserRound size={18} />
                                            )}
                                        </span>

                                        {/* DESKTOP USER INFORMATION */}

                                        <div
                                            className="
                                                hidden max-w-[130px]
                                                text-left xl:block
                                            "
                                        >
                                            <p
                                                className="
                                                    truncate text-xs
                                                    font-semibold
                                                    text-white
                                                "
                                            >
                                                {displayName}
                                            </p>

                                            <p
                                                className="
                                                    mt-0.5 text-[10px]
                                                    text-white/40
                                                "
                                            >
                                                {isAdmin
                                                    ? t("admin")
                                                    : t("user")}
                                            </p>
                                        </div>

                                        <ChevronDown
                                            size={14}
                                            className={`
                                                hidden text-white/40
                                                transition-transform
                                                duration-300 lg:block
                                                ${profileOpen
                                                    ? "rotate-180"
                                                    : ""
                                                }
                                            `}
                                        />
                                    </button>

                                    {/* ================= DROPDOWN PANEL ================= */}

                                    <div
                                        id="account-dropdown"
                                        aria-hidden={!profileOpen}
                                        className={`
                                            absolute
                                            right-[-48px]
                                            top-[calc(100%+18px)]
                                            z-[100]
                                            w-[285px]
                                            max-w-[calc(100vw-24px)]
                                            max-h-[calc(100dvh-100px)]
                                            overflow-y-auto
                                            origin-top-right
                                            rounded-[22px]
                                            border border-white/10
                                            bg-[#1c201b]
                                            p-2
                                            shadow-2xl shadow-black/40
                                            transition-all duration-200
                                            sm:right-[-56px]
                                            lg:right-0
                                            lg:top-[calc(100%+16px)]
                                            ${profileOpen
                                                ? "visible translate-y-0 scale-100 opacity-100"
                                                : "invisible -translate-y-2 scale-95 opacity-0 pointer-events-none"
                                            }
                                        `}
                                    >
                                        {/* ACCOUNT INFORMATION */}

                                        <div
                                            className="
                                                rounded-2xl
                                                bg-white/[0.035]
                                                p-4
                                            "
                                        >
                                            <div
                                                className="
                                                    flex items-center
                                                    gap-3
                                                "
                                            >
                                                <span
                                                    className="
                                                        grid size-12
                                                        shrink-0
                                                        place-items-center
                                                        rounded-full
                                                        bg-gradient-to-br
                                                        from-[#ead7b4]
                                                        to-[#ad8754]
                                                        text-base font-bold
                                                        text-[#211d16]
                                                    "
                                                >
                                                    {initials}
                                                </span>

                                                <div className="min-w-0">
                                                    <p
                                                        className="
                                                            truncate
                                                            text-sm
                                                            font-semibold
                                                            text-white
                                                        "
                                                    >
                                                        {displayName}
                                                    </p>

                                                    <p
                                                        className="
                                                            mt-1 truncate
                                                            text-xs
                                                            text-white/40
                                                        "
                                                    >
                                                        {session?.email}
                                                    </p>

                                                    <span
                                                        className="
                                                            mt-2
                                                            inline-flex
                                                            rounded-full
                                                            bg-[#cfb183]/10
                                                            px-2.5 py-1
                                                            text-[10px]
                                                            font-medium
                                                            text-[#cfb183]
                                                        "
                                                    >
                                                        {isAdmin
                                                            ? t("admin")
                                                            : t("user")}
                                                    </span>
                                                </div>
                                            </div>
                                        </div>

                                        {/* ACCOUNT LINKS */}

                                        <div className="space-y-1 py-2">
                                            {accountLinks.map((item) => {
                                                const Icon = item.icon;

                                                return (
                                                    <Link
                                                        key={item.href}
                                                        to={item.href}
                                                        onClick={closeMenus}
                                                        tabIndex={
                                                            profileOpen
                                                                ? 0
                                                                : -1
                                                        }
                                                        className="
                                                            group flex
                                                            min-h-[46px]
                                                            items-center
                                                            gap-3
                                                            rounded-xl
                                                            px-3 py-3
                                                            text-sm
                                                            text-white/70
                                                            transition-all
                                                            hover:bg-white/[0.06]
                                                            hover:text-white
                                                            active:bg-white/10
                                                        "
                                                    >
                                                        <Icon
                                                            size={18}
                                                            strokeWidth={1.7}
                                                            className="
                                                                shrink-0
                                                                text-[#cfb183]
                                                            "
                                                        />

                                                        <span className="flex-1">
                                                            {item.label}
                                                        </span>

                                                        <ArrowUpRight
                                                            size={14}
                                                            className="
                                                                text-white/20
                                                                transition-colors
                                                                group-hover:text-[#cfb183]
                                                            "
                                                        />
                                                    </Link>
                                                );
                                            })}
                                        </div>

                                        {/* LOGOUT */}

                                        <div
                                            className="
                                                border-t
                                                border-white/[0.07]
                                                pt-2
                                            "
                                        >
                                            <button
                                                type="button"
                                                onClick={handleLogout}
                                                tabIndex={
                                                    profileOpen ? 0 : -1
                                                }
                                                className="
                                                    flex min-h-[46px]
                                                    w-full items-center
                                                    gap-3 rounded-xl
                                                    px-3 py-3
                                                    text-sm
                                                    text-red-400
                                                    transition-colors
                                                    hover:bg-red-500/10
                                                    active:bg-red-500/15
                                                "
                                            >
                                                <LogOut size={18} />

                                                {t("logout")}
                                            </button>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        ) : (
                            <>
                                {/* ================= DESKTOP GUEST ================= */}

                                <div
                                    className="
                                        hidden items-center
                                        gap-2 lg:flex
                                    "
                                >
                                    <Link
                                        to="/login"
                                        onClick={closeMenus}
                                        className="
                                            group flex h-11
                                            items-center gap-2
                                            rounded-full px-4
                                            text-[13px]
                                            font-medium
                                            whitespace-nowrap
                                            text-white/70
                                            transition-all duration-300
                                            hover:bg-white/[0.05]
                                            hover:text-white
                                        "
                                    >
                                        <UserRound
                                            size={17}
                                            strokeWidth={1.8}
                                            className="
                                                group-hover:text-[#cfb183]
                                            "
                                        />

                                        {t("login")}
                                    </Link>

                                    <Link
                                        to="/register"
                                        onClick={closeMenus}
                                        className="
                                            group flex h-11
                                            items-center justify-center
                                            gap-2 rounded-full
                                            bg-gradient-to-r
                                            from-[#d8bd94]
                                            to-[#bc9867]
                                            px-5 text-[13px]
                                            font-semibold
                                            whitespace-nowrap
                                            text-[#171a16]
                                            shadow-lg
                                            shadow-[#cfb183]/10
                                            transition-all duration-300
                                            hover:-translate-y-0.5
                                            hover:shadow-[#cfb183]/25
                                            active:scale-95
                                        "
                                    >
                                        {t("register")}

                                        <ArrowUpRight
                                            size={17}
                                            className="
                                                transition-transform
                                                group-hover:-translate-y-0.5
                                                group-hover:translate-x-0.5
                                            "
                                        />
                                    </Link>
                                </div>

                                {/* ================= MOBILE GUEST LOGIN ================= */}

                                <Link
                                    to="/login"
                                    onClick={closeMenus}
                                    aria-label={t("login")}
                                    title={t("login")}
                                    className="
                                        grid size-10 shrink-0
                                        place-items-center
                                        rounded-full
                                        border border-[#cfb183]/30
                                        bg-[#cfb183]/10
                                        text-[#cfb183]
                                        transition-all duration-300
                                        hover:bg-[#cfb183]/20
                                        active:scale-95
                                        sm:size-11 lg:hidden
                                    "
                                >
                                    <UserRound
                                        size={19}
                                        strokeWidth={1.8}
                                    />
                                </Link>
                            </>
                        )}

                        {/* ================= MOBILE MENU BUTTON ================= */}

                        <button
                            ref={mobileButtonRef}
                            type="button"
                            aria-label={
                                menuOpen
                                    ? t("menuClose")
                                    : t("menuOpen")
                            }
                            aria-expanded={menuOpen}
                            aria-controls="mobile-navigation"
                            onClick={toggleMobileMenu}
                            className="
                                grid size-10 shrink-0
                                place-items-center
                                rounded-full
                                border border-white/10
                                bg-white/[0.025]
                                text-white
                                transition-all duration-300
                                hover:bg-white/10
                                active:scale-95
                                sm:size-11 lg:hidden
                            "
                        >
                            {menuOpen ? (
                                <X
                                    size={20}
                                    strokeWidth={1.8}
                                />
                            ) : (
                                <Menu
                                    size={21}
                                    strokeWidth={1.8}
                                />
                            )}
                        </button>
                    </div>
                </nav>
            </header>

            {/* ================= MOBILE BACKDROP ================= */}

            <div
                aria-hidden="true"
                onClick={closeMobileMenu}
                className={`
                    fixed inset-0 z-[60]
                    bg-black/60 backdrop-blur-sm
                    transition-all duration-300
                    lg:hidden
                    ${menuOpen
                        ? "visible opacity-100"
                        : "invisible opacity-0 pointer-events-none"
                    }
                `}
            />

            {/* ================= MOBILE SIDE PANEL ================= */}

            <aside
                ref={mobilePanelRef}
                id="mobile-navigation"
                role="dialog"
                aria-label={t("explore")}
                aria-modal={menuOpen ? true : undefined}
                aria-hidden={!menuOpen}
                inert={!menuOpen}
                className={`
                    fixed bottom-0 right-0 top-0
                    z-[70] flex
                    h-[100dvh]
                    w-[88%] max-w-[390px]
                    flex-col overflow-y-auto
                    overscroll-contain
                    border-l border-white/10
                    bg-[#151914]
                    p-5 text-white
                    shadow-2xl
                    transition-all duration-500
                    ease-[cubic-bezier(0.22,1,0.36,1)]
                    sm:p-6 lg:hidden
                    ${menuOpen
                        ? "visible translate-x-0"
                        : "invisible translate-x-full"
                    }
                `}
            >
                {/* MOBILE HEADER */}

                <div
                    className="
                        flex shrink-0
                        items-center justify-between
                    "
                >
                    <Link
                        to="/"
                        onClick={closeMenus}
                    >
                        <img
                            src={logo}
                            alt="Arsa Durağı"
                            className="
                                h-16 w-[130px]
                                object-contain
                            "
                        />
                    </Link>

                    <button
                        type="button"
                        onClick={closeMobileMenu}
                        aria-label={t("menuClose")}
                        className="
                            grid size-11 shrink-0
                            place-items-center
                            rounded-full
                            border border-white/10
                            transition-colors
                            hover:bg-white/10
                            active:scale-95
                        "
                    >
                        <X size={21} />
                    </button>
                </div>

                {/* MOBILE PROFILE CARD */}

                {session && (
                    <div
                        className="
                            mt-6 rounded-[22px]
                            border border-[#cfb183]/15
                            bg-gradient-to-br
                            from-[#cfb183]/10
                            to-transparent
                            p-4
                        "
                    >
                        <Link
                            to="/profile"
                            onClick={closeMenus}
                            className="
                                flex items-center gap-3
                            "
                        >
                            <span
                                className="
                                    grid size-12 shrink-0
                                    place-items-center
                                    rounded-full
                                    bg-gradient-to-br
                                    from-[#ead7b4]
                                    to-[#ad8754]
                                    font-bold text-[#211d16]
                                "
                            >
                                {initials}
                            </span>

                            <div className="min-w-0 flex-1">
                                <p
                                    className="
                                        truncate
                                        text-sm font-semibold
                                    "
                                >
                                    {displayName}
                                </p>

                                <p
                                    className="
                                        mt-1 truncate
                                        text-xs text-white/40
                                    "
                                >
                                    {session?.email}
                                </p>

                                <p
                                    className="
                                        mt-1.5 text-[10px]
                                        text-[#cfb183]
                                    "
                                >
                                    {isAdmin
                                        ? t("admin")
                                        : t("user")}
                                </p>
                            </div>

                            <ArrowUpRight
                                size={17}
                                className="
                                    shrink-0 text-[#cfb183]
                                "
                            />
                        </Link>
                    </div>
                )}

                {/* MOBILE NAVIGATION */}

                <p
                    className="
                        mb-3 mt-7
                        text-[10px] font-semibold
                        uppercase tracking-[0.25em]
                        text-white/35
                    "
                >
                    {t("discover")}
                </p>

                <div className="space-y-2">
                    {navigation.map((item, index) => {
                        const Icon = item.icon;

                        return (
                            <NavLink
                                key={item.href}
                                to={item.href}
                                end={item.href === "/"}
                                onClick={closeMenus}
                                style={{
                                    transitionDelay: menuOpen
                                        ? `${index * 60}ms`
                                        : "0ms",
                                }}
                                className={({ isActive }) => `
                                    group flex min-h-[54px]
                                    items-center gap-4
                                    rounded-2xl
                                    px-4 py-3.5
                                    text-sm font-medium
                                    transition-all duration-300
                                    ${isActive
                                        ? "bg-[#cfb183] text-[#171a16]"
                                        : "bg-white/[0.025] text-white/70 hover:bg-white/[0.06]"
                                    }
                                    ${menuOpen
                                        ? "translate-x-0 opacity-100"
                                        : "translate-x-5 opacity-0"
                                    }
                                `}
                            >
                                <Icon
                                    size={20}
                                    strokeWidth={1.7}
                                    className="shrink-0"
                                />

                                <span className="flex-1">
                                    {item.label}
                                </span>

                                <ArrowRight
                                    size={16}
                                    className="
                                        shrink-0 opacity-40
                                    "
                                />
                            </NavLink>
                        );
                    })}
                </div>

                {/* MOBILE ACCOUNT LINKS */}

                {session && (
                    <div
                        className="
                            mt-5 space-y-2
                            border-t border-white/10
                            pt-5
                        "
                    >
                        {accountLinks
                            .filter(
                                (item) =>
                                    item.href !== "/profile"
                            )
                            .map((item) => {
                                const Icon = item.icon;

                                return (
                                    <NavLink
                                        key={item.href}
                                        to={item.href}
                                        onClick={closeMenus}
                                        className={({ isActive }) => `
                                            flex min-h-[50px]
                                            items-center gap-4
                                            rounded-2xl
                                            px-4 py-3
                                            text-sm
                                            transition-colors
                                            ${isActive
                                                ? "bg-[#cfb183]/10 text-[#cfb183]"
                                                : "text-white/70 hover:bg-white/[0.06]"
                                            }
                                        `}
                                    >
                                        <Icon
                                            size={19}
                                            className="
                                                shrink-0
                                                text-[#cfb183]
                                            "
                                        />

                                        <span className="flex-1">
                                            {item.label}
                                        </span>

                                        <ArrowRight
                                            size={15}
                                            className="opacity-30"
                                        />
                                    </NavLink>
                                );
                            })}
                    </div>
                )}

                {/* ================= MOBILE BOTTOM ACTIONS ================= */}

                <div className="mt-auto pt-8">
                    {session ? (
                        <button
                            type="button"
                            onClick={handleLogout}
                            className="
                                flex min-h-[52px] w-full
                                items-center justify-center
                                gap-3 rounded-2xl
                                border border-red-400/20
                                bg-red-500/5
                                text-sm font-medium
                                text-red-400
                                transition-colors
                                hover:bg-red-500/10
                                active:scale-[0.98]
                            "
                        >
                            <LogOut size={18} />

                            {t("logout")}
                        </button>
                    ) : (
                        <div className="space-y-3">
                            <Link
                                to="/login"
                                onClick={closeMenus}
                                className="
                                    flex min-h-[52px]
                                    items-center
                                    justify-center gap-3
                                    rounded-2xl
                                    border border-white/10
                                    text-sm font-medium
                                    text-white/80
                                    transition-colors
                                    hover:bg-white/5
                                "
                            >
                                <LogIn size={18} />

                                {t("login")}
                            </Link>

                            <Link
                                to="/register"
                                onClick={closeMenus}
                                className="
                                    flex min-h-[52px]
                                    items-center
                                    justify-center gap-3
                                    rounded-2xl
                                    bg-gradient-to-r
                                    from-[#d8bd94]
                                    to-[#bc9867]
                                    text-sm font-semibold
                                    text-[#171a16]
                                    transition-all
                                    active:scale-[0.98]
                                "
                            >
                                {t("register")}

                                <ArrowUpRight size={18} />
                            </Link>
                        </div>
                    )}

                    <div className="mt-7 pb-2 text-center">
                        <p
                            className="
                                text-[10px]
                                tracking-[0.3em]
                                text-white/25
                            "
                        >
                            ARSA DURAĞI
                        </p>
                    </div>
                </div>
            </aside>
        </>
    );
}

export default Navbar;
