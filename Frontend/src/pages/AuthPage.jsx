import { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import {
    login,
    register,
    requestPasswordReset,
    requestRegistrationVerification,
    resetPassword,
} from "../services/api";
import {
    ArrowLeft,
    ArrowRight,
    Eye,
    EyeOff,
    LockKeyhole,
    Mail,
    MapPin,
    Phone,
    ShieldCheck,
    UserRound,
} from "lucide-react";
import { Link } from "react-router-dom";
import logo from "../assets/arsa-duragi-logo.png";
import { useI18n } from "../i18n/i18nCore.js";
import { format } from "../i18n/listingTranslations.js";

const RESEND_SECONDS = 60;

const fieldClassName =
    "h-12 w-full rounded-xl border border-[#e8e5df] bg-[#fbfaf8] pl-11 pr-4 text-sm text-[#292725] outline-none transition placeholder:text-[#aaa59d] focus:border-[#b99561] focus:ring-4 focus:ring-[#b99561]/10";

function AuthPage({ mode }) {
    const { t } = useI18n();
    const isRegister = mode === "register";
    const navigate = useNavigate();
    const location = useLocation();
    const [passwordVisible, setPasswordVisible] = useState(false);
    const [message, setMessage] = useState(
        location.state?.passwordChanged
            ? "passwordChangedNotice"
            : "",
    );
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [resendSeconds, setResendSeconds] = useState(0);

    // "Send the code again" is blocked for a minute, like on the server.
    useEffect(() => {
        if (resendSeconds <= 0) return undefined;
        const timer = window.setTimeout(() => setResendSeconds((value) => value - 1), 1000);
        return () => window.clearTimeout(timer);
    }, [resendSeconds]);

    const [email, setEmail] = useState("");
    const [verificationEmail, setVerificationEmail] = useState("");
    const [resetStep, setResetStep] = useState(null);

    const isReset = resetStep !== null;
    const isResetConfirmation = resetStep === "confirm";
    const canRegister =
        isRegister &&
        verificationEmail !== "" &&
        verificationEmail === email.trim().toLowerCase();

    const showPassword =
        isResetConfirmation || (!isReset && (!isRegister || canRegister));

    const submitLabel = isResetConfirmation
        ? t("authSubmitReset")
        : isReset || (isRegister && !canRegister)
          ? t("authSubmitSendCode")
          : isRegister
            ? t("authSubmitRegister")
            : t("authSubmitLogin");

    function showResetStep(step, feedback = "") {
        setResetStep(step);
        setPasswordVisible(false);
        setMessage(feedback);
    }

    async function handleSubmit(event) {
        event.preventDefault();
        if (isSubmitting) return;

        const form = event.currentTarget;
        const submitter = event.nativeEvent.submitter;
        const sendVerification =
            isRegister && (!canRegister || submitter?.value === "verify");

        if (sendVerification && !form.elements.email.reportValidity()) return;

        const formData = new FormData(form);
        const address = email.trim();
        const password = formData.get("password");
        const confirmPassword = formData.get("confirmPassword");

        if (isRegister && !/^[^@\s]+@gmail\.com$/i.test(address)) {
            setMessage("authGmailRequired");
            return;
        }

        if (
            ((isRegister && !sendVerification) || isResetConfirmation) &&
            password !== confirmPassword
        ) {
            setMessage("authPasswordMismatch");
            return;
        }

        setIsSubmitting(true);
        setMessage("");

        try {
            if (sendVerification) {
                const normalizedEmail = address.toLowerCase();
                await requestRegistrationVerification(normalizedEmail);
                setVerificationEmail(normalizedEmail);
                setMessage("authCodeSent");
                setResendSeconds(RESEND_SECONDS);
                return;
            }

            if (resetStep === "request") {
                await requestPasswordReset(address);
                showResetStep(
                    "confirm",
                    "authResetCodeSent",
                );
                return;
            }

            if (isResetConfirmation) {
                await resetPassword({
                    email: address,
                    token: formData.get("token").trim(),
                    newPassword: password,
                    confirmPassword,
                });
                showResetStep(null, "authPasswordUpdated");
                return;
            }

            let session = null;
            if (isRegister) {
                session = await register({
                    fullName: formData.get("name"),
                    email: address,
                    phoneNumber: formData.get("phone") || null,
                    password,
                    confirmPassword,
                    verificationToken: formData.get("token").trim(),
                });
            } else {
                session = await login({ email: address, password });
            }

            const returnPath = location.state?.from;
            const isAdmin = session?.roles?.some(
                (role) => String(role).toLowerCase() === "admin",
            );
            navigate(
                typeof returnPath === "string" &&
                    returnPath.startsWith("/") &&
                    !returnPath.startsWith("//")
                    ? returnPath
                    : isAdmin
                        ? "/admin"
                        : "/",
            );
        } catch (error) {
            setMessage(error.message || "authGenericError");
        } finally {
            setIsSubmitting(false);
        }
    }

    return (
        <main className="min-h-screen bg-[#f4f2ee] px-4 py-5 sm:px-8 sm:py-7">
            <div className="mx-auto flex max-w-[1120px] items-center justify-between">
                <Link
                    to="/"
                    aria-label={t("authHomeAria")}
                    className="inline-flex items-center"
                >
                    <img
                        src={logo}
                        alt="Arsa Durağı"
                        className="h-14 w-[126px] object-contain"
                    />
                </Link>
                <Link
                    to="/"
                    className="inline-flex items-center gap-2 rounded-full px-3 py-2 text-sm font-medium text-[#6d6964] transition hover:bg-white hover:text-[#292725]"
                >
                    <ArrowLeft size={16} />
                    <span className="hidden sm:inline">{t("authBackHome")}</span>
                    <span className="sm:hidden">{t("authBackHomeShort")}</span>
                </Link>
            </div>

            <section className="mx-auto mt-5 grid max-w-[1120px] overflow-hidden rounded-[28px] bg-white shadow-[0_24px_80px_rgba(39,35,29,0.09)] sm:mt-8 lg:min-h-[680px] lg:grid-cols-[0.92fr_1.08fr]">
                <aside className="relative isolate flex min-h-[230px] flex-col justify-end overflow-hidden bg-[#22241f] p-7 text-white sm:min-h-[280px] sm:p-10 lg:min-h-full lg:p-12">
                    <img
                        src="https://images.unsplash.com/photo-1500382017468-9049fed747ef?auto=format&fit=crop&w=1400&q=85"
                        alt=""
                        className="absolute inset-0 -z-20 size-full object-cover"
                    />
                    <div className="absolute inset-0 -z-10 bg-gradient-to-t from-[#171815]/95 via-[#171815]/55 to-[#171815]/20" />
                    <div className="absolute right-8 top-8 hidden size-40 rounded-full border border-white/15 lg:block" />
                    <div className="absolute right-16 top-16 hidden size-24 rounded-full border border-white/10 lg:block" />

                    <div className="mb-5 inline-flex w-fit items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-2 text-[11px] font-medium text-white/85 backdrop-blur-md">
                        <MapPin size={14} className="text-[#d2b184]" />
                        {t("authBadge")}
                    </div>
                    <h1 className="max-w-md font-display text-4xl leading-[1.05] font-medium sm:text-5xl">
                        {isRegister ? (
                            <>
                                {t("authHeroRegister1")}
                                <br />
                                <span className="italic text-[#d2b184]">
                                    {t("authHeroRegister2")}
                                </span>{" "}
                                {t("authHeroRegister3")}
                            </>
                        ) : (
                            <>
                                {t("authHeroLogin1")}
                                <br />
                                <span className="italic text-[#d2b184]">
                                    {t("authHeroLogin2")}
                                </span>
                            </>
                        )}
                    </h1>
                    <p className="mt-4 max-w-sm text-sm leading-6 text-white/70">
                        {t("authHeroText")}
                    </p>
                    <div className="mt-7 hidden items-center gap-2 text-xs text-white/65 lg:flex">
                        <ShieldCheck size={16} className="text-[#d2b184]" />
                        {t("authHeroFooter")}
                    </div>
                </aside>

                <div
                    key={mode}
                    className="auth-panel-enter flex items-center justify-center px-6 py-9 sm:px-12 sm:py-12 lg:px-16"
                >
                    <div className="w-full max-w-[410px]">
                        <p className="text-xs font-semibold tracking-[0.19em] text-[#9a794f] uppercase">
                            Arsa Durağı
                        </p>
                        <h2 className="mt-3 font-display text-[38px] leading-tight font-medium text-[#292725] sm:text-[44px]">
                            {isReset
                                ? t("authResetTitle")
                                : isRegister
                                  ? t("authRegisterTitle")
                                  : t("authLoginTitle")}
                        </h2>
                        <p className="mt-2 text-sm leading-6 text-[#77726b]">
                            {isReset
                                ? isResetConfirmation
                                  ? t("authResetConfirmText")
                                  : t("authResetRequestText")
                                : isRegister
                                  ? t("authRegisterText")
                                  : t("authLoginText")}
                        </p>

                        <form
                            key={resetStep ?? mode}
                            className="mt-7 space-y-4"
                            onSubmit={handleSubmit}
                            onChange={() => setMessage("")}
                        >
                            {isRegister && canRegister && (
                                <label className="block">
                                    <span className="mb-2 block text-xs font-semibold text-[#494640]">
                                        {t("authFullName")}
                                    </span>
                                    <span className="relative block">
                                        <UserRound
                                            size={17}
                                            className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-[#a19b92]"
                                        />
                                        <input
                                            className={fieldClassName}
                                            type="text"
                                            name="name"
                                            autoComplete="name"
                                            placeholder={t("authFullNamePlaceholder")}
                                            required
                                        />
                                    </span>
                                </label>
                            )}

                            <label className="block">
                                <span className="mb-2 block text-xs font-semibold text-[#494640]">
                                    {t("authEmail")}
                                </span>
                                <span className="relative block">
                                    <Mail
                                        size={17}
                                        className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-[#a19b92]"
                                    />
                                    <input
                                        className={fieldClassName}
                                        type="email"
                                        name="email"
                                        autoComplete="email"
                                        placeholder={isRegister ? "ad@gmail.com" : "ad@example.com"}
                                        value={email}
                                        onChange={(event) => {
                                            setEmail(event.target.value);
                                            setVerificationEmail("");
                                        }}
                                        readOnly={isSubmitting || isResetConfirmation}
                                        maxLength={256}
                                        required
                                    />
                                </span>
                            </label>

                            {isRegister && canRegister && (
                                <label className="block">
                                    <span className="mb-2 block text-xs font-semibold text-[#494640]">
                                        {t("authPhone")}
                                        <span className="ml-1 font-normal text-[#9a958c]">
                                            {t("authOptional")}
                                        </span>
                                    </span>
                                    <span className="relative block">
                                        <Phone
                                            size={17}
                                            className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-[#a19b92]"
                                        />
                                        <input
                                            className={fieldClassName}
                                            type="tel"
                                            name="phone"
                                            autoComplete="tel"
                                            placeholder="+994 50 123 45 67"
                                        />
                                    </span>
                                </label>
                            )}

                            {(canRegister || isResetConfirmation) && (
                                <label className="block">
                                    <span className="mb-2 block text-xs font-semibold text-[#494640]">
                                        {isRegister ? t("authGmailCode") : t("authResetCode")}
                                    </span>
                                    <input
                                        className={`${fieldClassName} pl-4`}
                                        name="token"
                                        autoComplete="one-time-code"
                                        inputMode="numeric"
                                        pattern="[0-9]{6}"
                                        maxLength={6}
                                        required
                                    />
                                </label>
                            )}

                            {showPassword && (
                                <label className="block">
                                    <span className="mb-2 block text-xs font-semibold text-[#494640]">
                                        {isResetConfirmation ? t("authNewPassword") : t("authPassword")}
                                    </span>
                                    <span className="relative block">
                                        <LockKeyhole
                                            size={17}
                                            className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-[#a19b92]"
                                        />
                                        <input
                                            className={`${fieldClassName} pr-12`}
                                            type={passwordVisible ? "text" : "password"}
                                            name="password"
                                            autoComplete={
                                                isRegister || isResetConfirmation
                                                    ? "new-password"
                                                    : "current-password"
                                            }
                                            placeholder={t("authPasswordPlaceholder")}
                                            minLength={8}
                                            required
                                        />
                                        <button
                                            type="button"
                                            onClick={() => setPasswordVisible((visible) => !visible)}
                                            aria-label={passwordVisible ? t("authHidePassword") : t("authShowPassword")}
                                            className="absolute top-1/2 right-3 grid size-8 -translate-y-1/2 place-items-center rounded-lg text-[#918b82] transition hover:bg-[#f0eee9] hover:text-[#494640]"
                                        >
                                            {passwordVisible ? <EyeOff size={17} /> : <Eye size={17} />}
                                        </button>
                                    </span>
                                </label>
                            )}

                            {(canRegister || isResetConfirmation) && (
                                <label className="block">
                                    <span className="mb-2 block text-xs font-semibold text-[#494640]">
                                        {t("authConfirmPassword")}
                                    </span>
                                    <span className="relative block">
                                        <LockKeyhole
                                            size={17}
                                            className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-[#a19b92]"
                                        />
                                        <input
                                            className={fieldClassName}
                                            type={passwordVisible ? "text" : "password"}
                                            name="confirmPassword"
                                            autoComplete="new-password"
                                            placeholder={t("authConfirmPasswordPlaceholder")}
                                            minLength={8}
                                            required
                                        />
                                    </span>
                                </label>
                            )}

                            {!isRegister && (
                                <button
                                    type="button"
                                    className="text-sm font-semibold text-[#8b6a40] hover:underline"
                                    disabled={isSubmitting}
                                    onClick={() => showResetStep(isReset ? null : "request")}
                                >
                                    {isReset ? t("authBackToLogin") : t("authForgotPassword")}
                                </button>
                            )}

                            {message && (
                                <p
                                    role="status"
                                    aria-live="polite"
                                    className="rounded-xl bg-[#f8f3eb] px-4 py-3 text-xs leading-5 text-[#775d3c]"
                                >
                                    {t(message)}
                                </p>
                            )}

                            <button
                                type="submit"
                                disabled={isSubmitting}
                                className="group flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#292725] px-5 text-sm font-semibold text-white shadow-lg shadow-[#292725]/10 transition hover:bg-[#3b3834] focus:outline-none focus:ring-4 focus:ring-[#b99561]/20"
                            >
                                {isSubmitting ? t("authWait") : submitLabel}
                                <ArrowRight
                                    size={17}
                                    className="transition-transform group-hover:translate-x-1"
                                />
                            </button>
                            {canRegister && (
                                <button
                                    type="submit"
                                    value="verify"
                                    formNoValidate
                                    className="text-sm font-semibold text-[#8b6a40] hover:underline"
                                    disabled={isSubmitting || resendSeconds > 0}
                                >
                                    {resendSeconds > 0
                                        ? format(t("authResendIn"), { seconds: resendSeconds })
                                        : t("authResendCode")}
                                </button>
                            )}
                        </form>

                        {!isReset && (
                            <p className="mt-6 text-center text-sm text-[#77726b]">
                                {isRegister ? t("authHaveAccount") : t("authNoAccount")}{" "}
                                <Link
                                    to={isRegister ? "/login" : "/register"}
                                    className="font-semibold text-[#8b6a40] underline-offset-4 transition hover:text-[#5f482d] hover:underline"
                                >
                                    {isRegister ? t("authSignIn") : t("authSignUp")}
                                </Link>
                            </p>
                        )}

                        <p className="mt-8 text-center text-[11px] leading-5 text-[#aaa59d]">
                            {t("authTerms")}
                        </p>
                    </div>
                </div>
            </section>
        </main>
    );
}

export default function AuthRoute({ mode }) {
    return <AuthPage key={mode} mode={mode} />;
}