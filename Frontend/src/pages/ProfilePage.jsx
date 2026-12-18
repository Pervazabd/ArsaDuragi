
import { useEffect, useRef, useState } from "react";
import {
    ArrowLeft,
    ArrowRight,
    Check,
    CheckCircle2,
    ChevronDown,
    Eye,
    EyeOff,
    Fingerprint,
    LockKeyhole,
    Mail,
    Phone,
    Save,
    ShieldCheck,
    UserRound,
    X,
    AlertCircle,
    LoaderCircle,
    Settings2,
} from "lucide-react";

import { Navigate, useNavigate } from "react-router-dom";

import {
    changeMyPassword,
    clearSession,
    getMyProfile,
    getSession,
    updateMyProfile,
    updateStoredProfile,
} from "../services/api";
import { useI18n } from "../i18n/i18nCore.js";
import { usePageTitle } from "../utils/usePageTitle.js";
import AccountActions from "../components/profile/AccountActions.jsx";

const EMPTY_PASSWORDS = {
    currentPassword: "",
    newPassword: "",
    confirmPassword: "",
};

function ProfileInput({
    label,
    icon: Icon,
    value,
    onChange,
    type = "text",
    placeholder,
    autoComplete,
    readOnly = false,
    hint,
}) {
    return (
        <label className="group block">
            <span className="mb-2.5 block text-sm font-semibold text-[#34453d]">
                {label}
            </span>

            <div className="relative">
                <Icon
                    size={18}
                    className="absolute left-4 top-1/2 -translate-y-1/2
                    text-[#8c968e] transition-colors duration-300
                    group-focus-within:text-[#a58b60]"
                />

                <input
                    type={type}
                    value={value}
                    onChange={onChange}
                    placeholder={placeholder}
                    autoComplete={autoComplete}
                    readOnly={readOnly}
                    aria-readonly={readOnly || undefined}
                    className="h-[54px] w-full rounded-xl border
                    border-[#e4e8e1] bg-[#f8f9f6] pl-12 pr-4
                    text-sm text-[#243b30] outline-none
                    transition-all duration-300
                    placeholder:text-[#a2aaa3]
                    hover:border-[#bac7bc]
                    focus:border-[#a58b60] focus:bg-white
                    focus:ring-4 focus:ring-[#a58b60]/10
                    read-only:cursor-not-allowed read-only:bg-[#eef0eb]
                    read-only:text-[#5d6b62] read-only:focus:ring-0"
                />
            </div>
            {hint && (
                <span className="mt-2 block text-xs text-[#7d877f]">{hint}</span>
            )}
        </label>
    );
}

function PasswordInput({
    label,
    value,
    onChange,
    autoComplete,
    t,
}) {
    const [visible, setVisible] = useState(false);

    return (
        <label className="group block">
            <span className="mb-2.5 block text-sm font-semibold text-[#34453d]">
                {label}
            </span>

            <div className="relative">
                <LockKeyhole
                    size={17}
                    className="absolute left-4 top-1/2
                    -translate-y-1/2 text-[#8c968e]
                    group-focus-within:text-[#a58b60]"
                />

                <input
                    type={visible ? "text" : "password"}
                    value={value}
                    onChange={onChange}
                    autoComplete={autoComplete}
                    placeholder="••••••••"
                    className="h-[54px] w-full rounded-xl border
                    border-[#e4e8e1] bg-[#f8f9f6] pl-12 pr-12
                    text-sm text-[#243b30] outline-none
                    transition-all duration-300
                    focus:border-[#a58b60] focus:bg-white
                    focus:ring-4 focus:ring-[#a58b60]/10"
                />

                <button
                    type="button"
                    onClick={() => setVisible(!visible)}
                    aria-label={
                        visible ? t("hidePassword") : t("showPassword")
                    }
                    aria-pressed={visible}
                    className="absolute right-3 top-1/2 grid size-8
                    -translate-y-1/2 place-items-center rounded-lg
                    text-[#849087] transition-colors
                    hover:bg-[#e9eee8] hover:text-[#234535]"
                >
                    {visible ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
            </div>
        </label>
    );
}

function LoadingSkeleton() {
    return (
        <div className="animate-pulse space-y-6">
            <div className="h-7 w-48 rounded-lg bg-[#e9ede7]" />

            <div className="space-y-3">
                <div className="h-4 w-24 rounded bg-[#e9ede7]" />
                <div className="h-14 rounded-xl bg-[#f0f2ee]" />
            </div>

            <div className="grid gap-5 sm:grid-cols-2">
                {[0, 1].map((item) => (
                    <div key={item} className="space-y-3">
                        <div className="h-4 w-20 rounded bg-[#e9ede7]" />
                        <div className="h-14 rounded-xl bg-[#f0f2ee]" />
                    </div>
                ))}
            </div>

            <div className="h-24 rounded-2xl bg-[#f0f2ee]" />
            <div className="ml-auto h-12 w-40 rounded-xl bg-[#e9ede7]" />
        </div>
    );
}

export default function ProfilePage() {
    const navigate = useNavigate();
    const { t } = useI18n();
    usePageTitle(t("profileTitle"));
    const session = getSession();
    const hasSession = Boolean(session);
    const dialogRef = useRef(null);

    const [profile, setProfile] = useState({
        fullName: "",
        email: "",
        phoneNumber: "",
    });

    const [initialProfile, setInitialProfile] = useState(null);
    const [passwords, setPasswords] = useState(EMPTY_PASSWORDS);

    const [loading, setLoading] = useState(true);
    const [loadFailed, setLoadFailed] = useState(false);
    const [saving, setSaving] = useState(false);

    const [error, setError] = useState("");
    const [message, setMessage] = useState("");

    const [passwordOpen, setPasswordOpen] = useState(false);
    const [confirmOpen, setConfirmOpen] = useState(false);

    useEffect(() => {
        if (!hasSession) return;

        let active = true;

        getMyProfile()
            .then((data) => {
                if (!active) return;

                const userData = {
                    fullName: data.fullName || "",
                    email: data.email || "",
                    phoneNumber: data.phoneNumber || "",
                };

                setProfile(userData);
                setInitialProfile(userData);
                setLoadFailed(false);
                updateStoredProfile(data);
            })
            .catch((err) => {
                if (!active) return;

                setLoadFailed(true);
                setError(err.message || "profileLoadError");
            })
            .finally(() => {
                if (active) setLoading(false);
            });

        return () => {
            active = false;
        };
    }, [hasSession]);

    useEffect(() => {
        const dialog = dialogRef.current;

        if (!dialog) return;

        if (confirmOpen && !dialog.open) {
            dialog.showModal();
        } else if (!confirmOpen && dialog.open) {
            dialog.close();
        }
    }, [confirmOpen]);

    if (!session) {
        return <Navigate to="/login" replace />;
    }

    const initials =
        profile.fullName
            .trim()
            .split(/\s+/)
            .filter(Boolean)
            .slice(0, 2)
            .map((word) => word[0].toUpperCase())
            .join("") || t("userFallback")[0];

    const wantsPasswordChange = Object.values(passwords).some(Boolean);

    const profileChanged =
        initialProfile !== null &&
        (
            profile.fullName !== initialProfile.fullName ||
            profile.email !== initialProfile.email ||
            profile.phoneNumber !== initialProfile.phoneNumber
        );

    const hasChanges = profileChanged || wantsPasswordChange;

    const passwordsMatch =
        passwords.newPassword &&
        passwords.newPassword === passwords.confirmPassword;

    const updateField = (key, value) => {
        setProfile((previous) => ({
            ...previous,
            [key]: value,
        }));

        setMessage("");
    };

    const updatePassword = (key, value) => {
        setPasswords((previous) => ({
            ...previous,
            [key]: value,
        }));

        setMessage("");
    };

    const resetChanges = () => {
        if (initialProfile) {
            setProfile({ ...initialProfile });
        }

        setPasswords({ ...EMPTY_PASSWORDS });
        setPasswordOpen(false);
        setError("");
        setMessage("");
    };

    const handleSubmit = (event) => {
        event.preventDefault();

        if (saving || !hasChanges || loadFailed) return;

        setError("");
        setMessage("");

        if (profile.fullName.trim().length < 2) {
            setError("nameValidation");
            return;
        }

        if (wantsPasswordChange) {
            if (
                !passwords.currentPassword ||
                !passwords.newPassword ||
                !passwords.confirmPassword
            ) {
                setPasswordOpen(true);
                setError("passwordFieldsRequired");
                return;
            }

            if (passwords.newPassword !== passwords.confirmPassword) {
                setError("passwordMismatchError");
                return;
            }

            if (passwords.currentPassword === passwords.newPassword) {
                setError("passwordMustDiffer");
                return;
            }
        }

        setConfirmOpen(true);
    };

    const saveChanges = async () => {
        setConfirmOpen(false);
        setSaving(true);
        setError("");
        setMessage("");

        let profileSaved = false;

        try {
            if (profileChanged) {
                const updatedProfile = {
                    ...profile,
                    fullName: profile.fullName.trim(),
                    email: profile.email.trim(),
                    phoneNumber: profile.phoneNumber.trim(),
                };

                const saved = await updateMyProfile(updatedProfile);
                updateStoredProfile(saved ?? updatedProfile);

                setProfile(updatedProfile);
                setInitialProfile(updatedProfile);
                profileSaved = true;
            }

            if (wantsPasswordChange) {
                await changeMyPassword(passwords);

                clearSession();

                navigate("/login", {
                    replace: true,
                    state: { passwordChanged: true },
                });

                return;
            }

            setPasswords({ ...EMPTY_PASSWORDS });
            setMessage("profileUpdated");
        } catch (err) {
            setError(
                profileSaved
                    ? `partialPasswordError|${err.message || ""}`
                    : err.message || "operationError"
            );
        } finally {
            setSaving(false);
        }
    };

    const formatStatus = (status) => {
        if (status.startsWith("partialPasswordError|")) {
            const detail = status.slice("partialPasswordError|".length);
            return `${t("partialPasswordError")} ${detail || t("unknownError")}`;
        }

        return t(status);
    };

    return (
        <main className="relative min-h-[85vh] overflow-hidden bg-[#f6f7f2]">

            {/* Custom animations */}
            <style>{`
                @keyframes profileFadeUp {
                    from {
                        opacity: 0;
                        transform: translateY(10px);
                    }
                    to {
                        opacity: 1;
                        transform: translateY(0);
                    }
                }

                @keyframes profileFadeRight {
                    from {
                        opacity: 0;
                        transform: translateY(10px);
                    }
                    to {
                        opacity: 1;
                        transform: translateY(0);
                    }
                }

                @keyframes profileModal {
                    from {
                        opacity: 0;
                        transform: translateY(12px) scale(.95);
                    }
                    to {
                        opacity: 1;
                        transform: translateY(0) scale(1);
                    }
                }

                @keyframes profileFloat {
                    0%, 100% {
                        transform: translateY(0);
                    }
                    50% {
                        transform: translateY(-7px);
                    }
                }

                .profile-fade-up {
                    animation: profileFadeUp .45s
                    cubic-bezier(.22,1,.36,1) both;
                }

                .profile-fade-right {
                    animation: profileFadeRight .45s
                    cubic-bezier(.22,1,.36,1) both;
                }

                .profile-modal[open] {
                    animation: profileModal .25s ease-out both;
                }

                .profile-floating {
                    animation: none; /* the endless floating was removed: calmer page */
                }

                .profile-modal::backdrop {
                    background: rgba(15,30,23,.55);
                    backdrop-filter: blur(6px);
                }

                @media (prefers-reduced-motion: reduce) {
                    .profile-fade-up,
                    .profile-fade-right,
                    .profile-modal,
                    .profile-floating {
                        animation: none !important;
                    }
                }
            `}</style>

            {/* Background decorations */}
            <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 overflow-hidden"
            >
                <div className="absolute -right-32 -top-40 size-[450px]
                    rounded-full bg-[#dbe7d9]/60 blur-[100px]"
                />

                <div className="absolute -bottom-24 -left-32 size-[350px]
                    rounded-full bg-[#e6dac2]/50 blur-[100px]"
                />
            </div>

            <div className="relative mx-auto max-w-[1180px]
                px-4 py-8 sm:px-7 sm:py-12 lg:py-16"
            >
                {/* Page heading */}
                <header className="profile-fade-up mb-8 sm:mb-10">
                    <button
                        type="button"
                        onClick={() => navigate(-1)}
                        className="group mb-7 inline-flex items-center
                        gap-2 text-sm font-medium text-[#718077]
                        transition-colors hover:text-[#234535]"
                    >
                        <ArrowLeft
                            size={17}
                            className="transition-transform duration-300
                            group-hover:-translate-x-1"
                        />
                        {t("profileBack")}
                    </button>

                    <div className="flex items-center gap-2">
                        <span className="h-px w-7 bg-[#b39a6d]" />

                        <span className="text-[10px] font-bold uppercase
                            tracking-[0.28em] text-[#a58b60]"
                        >
                            {t("profileEyebrow")}
                        </span>
                    </div>

                    <h1 className="mt-3 text-3xl font-bold
                        tracking-tight text-[#233d32]
                        sm:text-4xl lg:text-[44px]"
                    >
                        {t("profileTitle")}
                    </h1>

                    <p className="mt-3 max-w-lg text-sm leading-relaxed
                        text-[#7b887e] sm:text-[15px]"
                    >
                        {t("profileDescription")}
                    </p>
                </header>

                <div className="grid items-start gap-6
                    lg:grid-cols-[300px_minmax(0,1fr)] lg:gap-8"
                >
                    {/* Sidebar */}
                    <aside
                        className="profile-fade-right space-y-5"
                        style={{ animationDelay: "100ms" }}
                    >
                        {/* User card */}
                        <div className="relative overflow-hidden
                            rounded-[24px] bg-[#203d30] p-7
                            text-white shadow-xl shadow-[#203d30]/10"
                        >
                            <div className="pointer-events-none absolute
                                -right-16 -top-16 size-52 rounded-full
                                border border-white/10"
                            />

                            <div className="pointer-events-none absolute
                                -right-10 -top-10 size-40 rounded-full
                                border border-white/10"
                            />

                            <div className="pointer-events-none absolute
                                -bottom-20 -left-20 size-52 rounded-full
                                bg-[#9ab09a]/10 blur-2xl"
                            />

                            <div className="relative">
                                <div className="mb-7 flex items-center
                                    justify-between"
                                >
                                    <span className="text-[10px]
                                        font-semibold uppercase
                                        tracking-[0.22em] text-[#c2d0c3]"
                                    >
                                        {t("myAccount")}
                                    </span>

                                    <Fingerprint
                                        size={23}
                                        className="text-[#b9a477]"
                                    />
                                </div>

                                <div className="flex flex-col items-center
                                    text-center"
                                >
                                    <div className="profile-floating
                                        relative mb-5"
                                    >
                                        <div className="grid size-[94px]
                                            place-items-center rounded-full
                                            border border-[#d7c59e]/50
                                            bg-[#ffffff]/10 p-1.5"
                                        >
                                            <div className="grid size-full
                                                place-items-center rounded-full
                                                bg-gradient-to-br
                                                from-[#e4d2ad] to-[#a88c5d]
                                                text-[29px] font-bold
                                                tracking-wider text-[#263d30]"
                                            >
                                                {loading ? (
                                                    <UserRound size={31} />
                                                ) : (
                                                    initials
                                                )}
                                            </div>
                                        </div>

                                        <span className="absolute bottom-1
                                            right-1 grid size-7 place-items-center
                                            rounded-full border-[3px]
                                            border-[#203d30] bg-[#c1d6b5]
                                            text-[#203d30]"
                                        >
                                            <UserRound size={13} />
                                        </span>
                                    </div>

                                    <h2 className="max-w-full break-words
                                        text-xl font-semibold tracking-tight"
                                    >
                                        {loading
                                            ? t("profileLoading")
                                            : profile.fullName || t("userFallback")}
                                    </h2>

                                    <p className="mt-2 max-w-full break-all
                                        text-xs text-[#c5d1c7]"
                                    >
                                        {profile.email || t("privateAccount")}
                                    </p>
                                </div>

                                <div className="mt-7 border-t border-white/10
                                    pt-5"
                                >
                                    <div className="flex items-center gap-3
                                        rounded-xl border border-white/10
                                        bg-white/5 px-4 py-3"
                                    >
                                        <ShieldCheck
                                            size={20}
                                            className="shrink-0 text-[#d9c69e]"
                                        />

                                        <div>
                                            <p className="text-xs font-semibold">
                                                {t("accountSecurity")}
                                            </p>

                                            <p className="mt-1 text-[10px]
                                                text-[#b4c4b6]"
                                            >
                                                {t("manageSettings")}
                                            </p>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* Quick navigation */}
                        <div className="rounded-[20px] border
                            border-[#e2e7dd] bg-white p-3"
                        >
                            <p className="px-3 pb-3 pt-2 text-[10px]
                                font-bold uppercase tracking-[0.18em]
                                text-[#99a399]"
                            >
                                {t("settings")}
                            </p>

                            <button
                                type="button"
                                onClick={() =>
                                    document
                                        .getElementById("personal-information")
                                        ?.scrollIntoView({ behavior: "smooth" })
                                }
                                className="group flex w-full items-center
                                gap-3 rounded-xl bg-[#eef3ec] px-3 py-3.5
                                text-left text-sm font-semibold text-[#284535]
                                transition-colors hover:bg-[#e4ece1]"
                            >
                                <UserRound size={18} />

                                <span className="flex-1">
                                    {t("personalInformation")}
                                </span>

                                <ArrowRight
                                    size={15}
                                    className="transition-transform
                                    group-hover:translate-x-1"
                                />
                            </button>

                            <button
                                type="button"
                                onClick={() => {
                                    setPasswordOpen(true);

                                    document
                                        .getElementById("security-settings")
                                        ?.scrollIntoView({ behavior: "smooth" });
                                }}
                                className="group mt-1 flex w-full items-center
                                gap-3 rounded-xl px-3 py-3.5 text-left
                                text-sm font-medium text-[#7b887d]
                                transition-colors hover:bg-[#f4f6f1]
                                hover:text-[#284535]"
                            >
                                <LockKeyhole size={18} />

                                <span className="flex-1">
                                    {t("security")}
                                </span>

                                <ArrowRight
                                    size={15}
                                    className="transition-transform
                                    group-hover:translate-x-1"
                                />
                            </button>
                        </div>
                    </aside>

                    {/* Main content */}
                    <div
                        className="profile-fade-up space-y-5"
                        style={{ animationDelay: "200ms" }}
                    >
                        {/* Notifications */}
                        <div aria-live="polite">
                            {error && (
                                <div
                                    role="alert"
                                    className="profile-fade-up mb-5 flex
                                    items-start gap-3 rounded-2xl
                                    border border-red-200 bg-red-50
                                    p-4 text-sm text-red-700"
                                >
                                    <AlertCircle
                                        size={20}
                                        className="mt-0.5 shrink-0"
                                    />

                                    <div className="flex-1">
                                        <p className="font-semibold">
                                            {t("attention")}
                                        </p>
                                        <p className="mt-1 text-xs leading-relaxed">
                                            {formatStatus(error)}
                                        </p>
                                    </div>

                                    <button
                                        type="button"
                                        onClick={() => setError("")}
                                        aria-label={t("closeNotification")}
                                        className="rounded-lg p-1 hover:bg-red-100"
                                    >
                                        <X size={17} />
                                    </button>
                                </div>
                            )}

                            {message && (
                                <div
                                    role="status"
                                    className="profile-fade-up mb-5 flex
                                    items-start gap-3 rounded-2xl
                                    border border-emerald-200
                                    bg-emerald-50 p-4 text-emerald-800"
                                >
                                    <CheckCircle2
                                        size={21}
                                        className="mt-0.5 shrink-0"
                                    />

                                    <div className="flex-1">
                                        <p className="text-sm font-semibold">
                                            {t("success")}
                                        </p>

                                        <p className="mt-1 text-xs">
                                            {formatStatus(message)}
                                        </p>
                                    </div>

                                    <button
                                        type="button"
                                        onClick={() => setMessage("")}
                                        aria-label={t("closeNotification")}
                                    >
                                        <X size={18} />
                                    </button>
                                </div>
                            )}
                        </div>

                        <div className="rounded-[24px] border
                            border-[#e2e7dd] bg-white p-5
                            shadow-sm shadow-[#203d30]/5 sm:p-8"
                        >
                            {loading ? (
                                <LoadingSkeleton />
                            ) : loadFailed ? (
                                <div className="py-12 text-center">
                                    <AlertCircle
                                        size={32}
                                        className="mx-auto mb-4 text-[#a58b60]"
                                    />

                                    <p className="text-sm text-[#718077]">
                                        {t("profileLoadFailed")}
                                    </p>

                                    <button
                                        type="button"
                                        onClick={() => window.location.reload()}
                                        className="mt-5 rounded-xl bg-[#234535]
                                        px-5 py-3 text-sm text-white"
                                    >
                                        {t("retry")}
                                    </button>
                                </div>
                            ) : (
                                <form onSubmit={handleSubmit}>
                                    <fieldset disabled={saving}>

                                        {/* Personal information */}
                                        <section
                                            id="personal-information"
                                            className="scroll-mt-28"
                                        >
                                            <div className="mb-7 flex
                                                items-center gap-4"
                                            >
                                                <div className="grid size-12
                                                    shrink-0 place-items-center
                                                    rounded-2xl bg-[#eef3eb]
                                                    text-[#345442]"
                                                >
                                                    <UserRound size={23} />
                                                </div>

                                                <div>
                                                    <h2 className="text-lg
                                                        font-bold text-[#263e32]"
                                                    >
                                                        {t("personalInformation")}
                                                    </h2>

                                                    <p className="mt-1 text-xs
                                                        leading-relaxed
                                                        text-[#89958b]"
                                                    >
                                                        {t("baseAccountInfo")}
                                                    </p>
                                                </div>

                                                <Settings2
                                                    size={20}
                                                    className="ml-auto hidden
                                                    text-[#acb5ac] sm:block"
                                                />
                                            </div>

                                            <div className="grid gap-5
                                                sm:grid-cols-2"
                                            >
                                                <div className="sm:col-span-2">
                                                    <ProfileInput
                                                        label={t("fullName")}
                                                        icon={UserRound}
                                                        value={profile.fullName}
                                                        placeholder={t("fullNamePlaceholder")}
                                                        autoComplete="name"
                                                        onChange={(event) =>
                                                            updateField(
                                                                "fullName",
                                                                event.target.value
                                                            )
                                                        }
                                                    />
                                                </div>

                                                <ProfileInput
                                                    label={t("emailAddress")}
                                                    icon={Mail}
                                                    type="email"
                                                    value={profile.email}
                                                    placeholder="example@mail.com"
                                                    autoComplete="email"
                                                    readOnly
                                                    hint={t("emailLocked")}
                                                />

                                                <ProfileInput
                                                    label={t("phoneNumber")}
                                                    icon={Phone}
                                                    type="tel"
                                                    value={profile.phoneNumber}
                                                    placeholder="+994 XX XXX XX XX"
                                                    autoComplete="tel"
                                                    onChange={(event) =>
                                                        updateField(
                                                            "phoneNumber",
                                                            event.target.value
                                                        )
                                                    }
                                                />
                                            </div>
                                        </section>

                                        <div className="my-8 h-px bg-[#edf0e9]" />

                                        {/* Security section */}
                                        <section
                                            id="security-settings"
                                            className="scroll-mt-28"
                                        >
                                            <div className="mb-5 flex
                                                items-center gap-4"
                                            >
                                                <div className="grid size-12
                                                    shrink-0 place-items-center
                                                    rounded-2xl bg-[#f3eee4]
                                                    text-[#9f8357]"
                                                >
                                                    <ShieldCheck size={23} />
                                                </div>

                                                <div>
                                                    <h2 className="text-lg
                                                        font-bold text-[#263e32]"
                                                    >
                                                        {t("security")}
                                                    </h2>

                                                    <p className="mt-1 text-xs
                                                        text-[#89958b]"
                                                    >
                                                        {t("passwordSettings")}
                                                    </p>
                                                </div>
                                            </div>

                                            {/* Expandable password card */}
                                            <div className={`overflow-hidden
                                                rounded-2xl border
                                                transition-all duration-300
                                                ${passwordOpen
                                                    ? "border-[#c6d3c4] bg-white"
                                                    : "border-[#e3e8df] bg-[#f9faf7]"
                                                }`}
                                            >
                                                <button
                                                    type="button"
                                                    aria-expanded={passwordOpen}
                                                    aria-controls="password-fields"
                                                    onClick={() =>
                                                        setPasswordOpen(
                                                            (previous) => !previous
                                                        )
                                                    }
                                                    className="group flex w-full
                                                    items-center gap-3 p-4
                                                    text-left sm:gap-4 sm:p-5"
                                                >
                                                    <div className="grid size-10
                                                        shrink-0 place-items-center
                                                        rounded-xl border
                                                        border-[#e5e9e0] bg-white
                                                        text-[#526f5b]"
                                                    >
                                                        <LockKeyhole size={19} />
                                                    </div>

                                                    <div className="min-w-0 flex-1">
                                                        <p className="text-sm
                                                            font-semibold
                                                            text-[#304b3b]"
                                                        >
                                                            {t("changePassword")}
                                                        </p>

                                                        <p className="mt-1 text-xs
                                                            leading-relaxed
                                                            text-[#89958b]"
                                                        >
                                                            {t("setNewPassword")}
                                                        </p>
                                                    </div>

                                                    <ChevronDown
                                                        size={20}
                                                        className={`shrink-0
                                                            text-[#75877a]
                                                            transition-transform
                                                            duration-500
                                                            ${passwordOpen
                                                                ? "rotate-180"
                                                                : ""
                                                            }`}
                                                    />
                                                </button>

                                                <div
                                                    id="password-fields"
                                                    inert={!passwordOpen ? true : undefined}
                                                    className={`grid
                                                        transition-all duration-500
                                                        ease-in-out
                                                        ${passwordOpen
                                                            ? "grid-rows-[1fr] opacity-100"
                                                            : "grid-rows-[0fr] opacity-0"
                                                        }`}
                                                >
                                                    <div className="min-h-0
                                                        overflow-hidden"
                                                    >
                                                        <div className="space-y-5
                                                            border-t
                                                            border-[#e9ede5]
                                                            p-4 sm:p-5"
                                                        >
                                                            <PasswordInput
                                                                label={t("currentPassword")}
                                                                value={passwords.currentPassword}
                                                                autoComplete="current-password"
                                                                t={t}
                                                                onChange={(event) =>
                                                                    updatePassword(
                                                                        "currentPassword",
                                                                        event.target.value
                                                                    )
                                                                }
                                                            />

                                                            <div className="grid
                                                                gap-5 sm:grid-cols-2"
                                                            >
                                                                <PasswordInput
                                                                    label={t("newPassword")}
                                                                    value={passwords.newPassword}
                                                                    autoComplete="new-password"
                                                                    t={t}
                                                                    onChange={(event) =>
                                                                        updatePassword(
                                                                            "newPassword",
                                                                            event.target.value
                                                                        )
                                                                    }
                                                                />

                                                                <PasswordInput
                                                                    label={t("confirmPassword")}
                                                                    value={passwords.confirmPassword}
                                                                    autoComplete="new-password"
                                                                    t={t}
                                                                    onChange={(event) =>
                                                                        updatePassword(
                                                                            "confirmPassword",
                                                                            event.target.value
                                                                        )
                                                                    }
                                                                />
                                                            </div>

                                                            {passwords.confirmPassword && (
                                                                <div className={`flex
                                                                    items-center gap-2
                                                                    text-xs
                                                                    ${passwordsMatch
                                                                        ? "text-emerald-600"
                                                                        : "text-red-500"
                                                                    }`}
                                                                >
                                                                    {passwordsMatch ? (
                                                                        <Check size={15} />
                                                                    ) : (
                                                                        <AlertCircle size={15} />
                                                                    )}

                                                                    {passwordsMatch
                                                                        ? t("passwordsMatch")
                                                                        : t("passwordsMismatch")}
                                                                </div>
                                                            )}

                                                            <div className="flex
                                                                items-start gap-3
                                                                rounded-xl
                                                                bg-[#f3f5ef] p-3.5"
                                                            >
                                                                <ShieldCheck
                                                                    size={18}
                                                                    className="mt-0.5
                                                                    shrink-0
                                                                    text-[#8b7958]"
                                                                />

                                                                <p className="text-xs
                                                                    leading-relaxed
                                                                    text-[#788578]"
                                                                >
                                                                    {t("passwordSecurityNote")}
                                                                </p>
                                                            </div>

                                                            <button
                                                                type="button"
                                                                onClick={() => {
                                                                    setPasswords({
                                                                        ...EMPTY_PASSWORDS,
                                                                    });
                                                                    setPasswordOpen(false);
                                                                }}
                                                                className="text-xs
                                                                font-medium
                                                                text-[#8a958b]
                                                                transition-colors
                                                                hover:text-[#284535]"
                                                            >
                                                                {t("cancelPasswordChange")}
                                                            </button>
                                                        </div>
                                                    </div>
                                                </div>
                                            </div>
                                        </section>

                                        {/* Form footer */}
                                        <div className="mt-8 flex flex-col
                                            gap-4 border-t border-[#edf0e9]
                                            pt-6 sm:flex-row sm:items-center
                                            sm:justify-between"
                                        >
                                            <div className="flex items-center gap-2">
                                                <span className={`size-2
                                                    rounded-full transition-colors
                                                    ${hasChanges
                                                        ? "animate-pulse bg-amber-500"
                                                        : "bg-[#8da68b]"
                                                    }`}
                                                />

                                                <span className="text-xs
                                                    text-[#89958b]"
                                                >
                                                    {hasChanges
                                                        ? t("unsavedChanges")
                                                        : t("allCurrent")}
                                                </span>
                                            </div>

                                            <div className="flex gap-3">
                                                <button
                                                    type="button"
                                                    onClick={resetChanges}
                                                    disabled={!hasChanges || saving}
                                                    className="h-12 flex-1 rounded-xl
                                                    border border-[#e1e6dd]
                                                    px-5 text-sm font-semibold
                                                    text-[#718077]
                                                    transition-all duration-300
                                                    hover:border-[#a8b6a5]
                                                    hover:bg-[#f3f5ef]
                                                    disabled:cursor-not-allowed
                                                    disabled:opacity-40
                                                    sm:flex-none"
                                                >
                                                    {t("cancel")}
                                                </button>

                                                <button
                                                    type="submit"
                                                    disabled={saving || !hasChanges}
                                                    className="group relative inline-flex
                                                    h-12 flex-1 items-center
                                                    justify-center gap-2
                                                    overflow-hidden rounded-xl
                                                    bg-[#234535] px-6 text-sm
                                                    font-semibold text-white
                                                    shadow-lg shadow-[#234535]/15
                                                    transition-all duration-300
                                                    hover:-translate-y-0.5
                                                    hover:bg-[#315b46]
                                                    hover:shadow-xl
                                                    active:scale-[0.97]
                                                    disabled:cursor-not-allowed
                                                    disabled:translate-y-0
                                                    disabled:opacity-50
                                                    sm:flex-none"
                                                >
                                                    {saving ? (
                                                        <LoaderCircle
                                                            size={17}
                                                            className="animate-spin"
                                                        />
                                                    ) : (
                                                        <Save size={17} />
                                                    )}

                                                    {saving
                                                        ? t("saving")
                                                        : t("save")}
                                                </button>
                                            </div>
                                        </div>
                                    </fieldset>
                                </form>
                            )}

                            {!loading && !loadFailed && (
                                <AccountActions
                                    t={t}
                                    onEmailChanged={(user) => {
                                        const email = user?.email ?? "";
                                        setProfile((current) => ({ ...current, email }));
                                        setInitialProfile((current) => current && { ...current, email });
                                        updateStoredProfile(user);
                                    }}
                                    onDeleted={() => navigate("/", { replace: true })}
                                />
                            )}
                        </div>

                        {/* Bottom information */}
                        <div className="flex items-center justify-center
                            gap-2 py-2 text-xs text-[#929e93]"
                        >
                            <LockKeyhole size={13} />

                            <span>
                                {t("accountPrivacy")}
                            </span>
                        </div>
                    </div>
                </div>
            </div>

            {/* Confirmation modal */}
            <dialog
                ref={dialogRef}
                onCancel={() => setConfirmOpen(false)}
                aria-labelledby="confirm-title"
                aria-describedby="confirm-description"
                className="profile-modal fixed inset-0 m-auto
                w-[calc(100%-32px)] max-w-[420px] rounded-[26px]
                border border-[#e4e8df] bg-white p-0
                shadow-2xl"
            >
                <div className="relative p-6 sm:p-8">
                    <button
                        type="button"
                        onClick={() => setConfirmOpen(false)}
                        aria-label={t("closeDialog")}
                        className="absolute right-4 top-4 grid size-9
                        place-items-center rounded-full text-[#89958b]
                        transition-colors hover:bg-[#f0f3ed]"
                    >
                        <X size={19} />
                    </button>

                    <div className="mx-auto mb-5 grid size-[72px]
                        place-items-center rounded-[22px] bg-[#edf3e9]
                        text-[#345b43]"
                    >
                        {wantsPasswordChange ? (
                            <ShieldCheck size={34} />
                        ) : (
                            <Save size={30} />
                        )}
                    </div>

                    <h2
                        id="confirm-title"
                        className="text-center text-xl font-bold
                        text-[#263e32]"
                    >
                        {t("confirmChanges")}
                    </h2>

                    <p
                        id="confirm-description"
                        className="mt-3 text-center text-sm leading-relaxed
                        text-[#859086]"
                    >
                        {wantsPasswordChange
                            ? t("confirmPasswordUpdate")
                            : t("confirmProfileUpdate")}
                    </p>

                    <div className="mt-7 grid grid-cols-2 gap-3">
                        <button
                            type="button"
                            autoFocus
                            onClick={() => setConfirmOpen(false)}
                            className="h-12 rounded-xl border
                            border-[#dfe5db] text-sm font-semibold
                            text-[#778477] transition-colors
                            hover:bg-[#f3f5f0]"
                        >
                            {t("cancel")}
                        </button>

                        <button
                            type="button"
                            onClick={saveChanges}
                            className="flex h-12 items-center justify-center
                            gap-2 rounded-xl bg-[#234535] text-sm
                            font-semibold text-white transition-all
                            hover:bg-[#315b46] active:scale-95"
                        >
                            <Check size={17} />
                            {t("confirm")}
                        </button>
                    </div>
                </div>
            </dialog>
        </main>
    );
}
