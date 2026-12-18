import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
    ArrowLeft,
    ArrowRight,
    CheckCircle2,
    Eye,
    EyeOff,
    LoaderCircle,
    LockKeyhole,
    Mail,
    MailCheck,
    MapPin,
    Phone,
    ShieldCheck,
    UserRound,
} from "lucide-react";
import {
    login,
    register,
    requestPasswordReset,
    requestRegistrationVerification,
    resetPassword,
    verifyPasswordResetCode,
    verifyRegistrationCode,
} from "../services/api";
import logo from "../assets/arsa-duragi-logo.png";
import { useI18n } from "../i18n/i18nCore.js";
import { usePageTitle } from "../utils/usePageTitle.js";
import { format } from "../i18n/listingTranslations.js";
import SpamHint from "../components/SpamHint.jsx";
import OtpInput from "../components/auth/OtpInput.jsx";
import StepIndicator from "../components/auth/StepIndicator.jsx";
import PasswordStrength from "../components/auth/PasswordStrength.jsx";
import { isStrongPassword } from "../utils/passwordRules.js";

const RESEND_SECONDS = 60;
const GMAIL = /^[^@\s+]+@gmail\.com$/i; // no "+" aliases: the API refuses them

const fieldClassName =
    "h-12 w-full rounded-xl border border-[#e8e5df] bg-[#fbfaf8] pl-11 pr-4 text-sm text-[#292725] outline-none transition duration-200 placeholder:text-[#aaa59d] hover:border-[#d9d3c8] focus:border-[#b99561] focus:bg-white focus:ring-4 focus:ring-[#b99561]/10";

// Which steps each flow has, in order. "login" is a single step.
const FLOWS = {
    login: ["credentials"],
    register: ["email", "code", "details"],
    reset: ["email", "code", "password"],
};

function Field({ label, hint, icon: Icon, children }) {
    return (
        <label className="block">
            <span className="mb-2 block text-xs font-semibold text-[#494640]">
                {label}
                {hint && <span className="ml-1 font-normal text-[#9a958c]">{hint}</span>}
            </span>
            <span className="relative block">
                {Icon && (
                    <Icon size={17} className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-[#a19b92]" />
                )}
                {children}
            </span>
        </label>
    );
}

function PasswordField({ label, value, onChange, visible, onToggle, autoComplete, placeholder, t, autoFocus }) {
    return (
        <Field label={label} icon={LockKeyhole}>
            <input
                className={`${fieldClassName} pr-12`}
                type={visible ? "text" : "password"}
                autoComplete={autoComplete}
                placeholder={placeholder}
                value={value}
                onChange={(event) => onChange(event.target.value)}
                minLength={8}
                required
                autoFocus={autoFocus}
            />
            <button
                type="button"
                onClick={onToggle}
                aria-label={visible ? t("authHidePassword") : t("authShowPassword")}
                className="absolute top-1/2 right-3 grid size-8 -translate-y-1/2 place-items-center rounded-lg text-[#918b82] transition hover:bg-[#f0eee9] hover:text-[#494640]"
            >
                {visible ? <EyeOff size={17} /> : <Eye size={17} />}
            </button>
        </Field>
    );
}

function SubmitButton({ busy, children, t }) {
    return (
        <motion.button
            type="submit"
            disabled={busy}
            whileHover={busy ? undefined : { y: -1 }}
            whileTap={busy ? undefined : { scale: 0.98 }}
            className="group flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#292725] px-5 text-sm font-semibold text-white shadow-lg shadow-[#292725]/15 transition-colors hover:bg-[#3b3834] focus:outline-none focus:ring-4 focus:ring-[#b99561]/25 disabled:cursor-wait disabled:opacity-80"
        >
            {busy ? (
                <>
                    <LoaderCircle size={17} className="animate-spin" />
                    {t("authWait")}
                </>
            ) : (
                <>
                    {children}
                    <ArrowRight size={17} className="transition-transform group-hover:translate-x-1" />
                </>
            )}
        </motion.button>
    );
}

/** The API answers in English; the usual auth errors are shown in the selected language instead. */
function errorKey(error) {
    const text = String(error?.message ?? "").toLowerCase();
    if (error?.status === 429) return "authTooManyRequests";
    if (error?.status === 503) return "authEmailUnavailable";
    if (text.includes("'+' alias")) return "authNoPlusAlias";
    if (text.includes("verification code") || text.includes("reset code") || text.includes("six digits")) return "authInvalidCode";
    if (text.includes("invalid email or password")) return "authInvalidLogin";
    if (text.includes("already exists")) return "authEmailTaken";
    if (text.includes("too many failed attempts")) return "authLockedOut";
    if (text.includes("gmail.com")) return "authGmailRequired";
    return error?.message || "authGenericError";
}

function AuthPage({ mode }) {
    const { t } = useI18n();
    usePageTitle(t(mode === "register" ? "register" : "login"));
    const navigate = useNavigate();
    const location = useLocation();
    const reduceMotion = useReducedMotion();

    const [flow, setFlow] = useState(mode === "register" ? "register" : "login");
    const [stepIndex, setStepIndex] = useState(0);
    const [direction, setDirection] = useState(1);

    const [email, setEmail] = useState("");
    const [code, setCode] = useState("");
    const [fullName, setFullName] = useState("");
    const [phone, setPhone] = useState("");
    const [password, setPassword] = useState("");
    const [confirmPassword, setConfirmPassword] = useState("");
    const [passwordVisible, setPasswordVisible] = useState(false);

    const [busy, setBusy] = useState(false);
    const [codeInvalid, setCodeInvalid] = useState(0);
    const [resendSeconds, setResendSeconds] = useState(0);
    const [message, setMessage] = useState(
        location.state?.passwordChanged ? { tone: "success", key: "passwordChangedNotice" } : null,
    );

    const steps = FLOWS[flow];
    const step = steps[stepIndex];
    const isRegister = flow === "register";

    // "Send the code again" is blocked for a minute, like on the server.
    useEffect(() => {
        if (resendSeconds <= 0) return undefined;
        const timer = window.setTimeout(() => setResendSeconds((value) => value - 1), 1000);
        return () => window.clearTimeout(timer);
    }, [resendSeconds]);

    const goTo = (nextFlow, nextIndex, feedback = null) => {
        setDirection(nextFlow !== flow || nextIndex > stepIndex ? 1 : -1);
        setFlow(nextFlow);
        setStepIndex(nextIndex);
        setMessage(feedback);
        setPasswordVisible(false);
        if (nextIndex <= 1) {
            setPassword("");
            setConfirmPassword("");
        }
    };

    const fail = (error) => setMessage({ tone: "error", key: errorKey(error) });

    async function run(action) {
        if (busy) return;
        setBusy(true);
        setMessage(null);
        try {
            await action();
        } catch (error) {
            fail(error);
        } finally {
            setBusy(false);
        }
    }

    // ---------------------------------------------------------------- step actions

    const sendCode = (event) => {
        event?.preventDefault();
        const address = email.trim().toLowerCase();
        if (isRegister && !GMAIL.test(address)) {
            setMessage({ tone: "error", key: "authGmailRequired" });
            return;
        }
        run(async () => {
            if (isRegister) await requestRegistrationVerification(address);
            else await requestPasswordReset(address);
            setEmail(address);
            setCode("");
            setResendSeconds(RESEND_SECONDS);
            if (step === "email") goTo(flow, 1);
            else setMessage({ tone: "success", key: isRegister ? "authCodeSent" : "authResetCodeSent" });
        });
    };

    const checkCode = (value = code) => {
        if (value.length !== 6) return;
        run(async () => {
            try {
                if (isRegister) await verifyRegistrationCode(email, value);
                else await verifyPasswordResetCode(email, value);
            } catch (error) {
                setCode("");
                setCodeInvalid((count) => count + 1);
                throw error;
            }
            goTo(flow, 2, { tone: "success", key: "authCodeVerified" });
        });
    };

    const submitPasswordStep = (event) => {
        event.preventDefault();
        if (!isStrongPassword(password)) {
            setMessage({ tone: "error", key: "authPwWeak" });
            return;
        }
        if (password !== confirmPassword) {
            setMessage({ tone: "error", key: "authPasswordMismatch" });
            return;
        }

        run(async () => {
            if (isRegister) {
                const session = await register({
                    fullName: fullName.trim(),
                    email,
                    phoneNumber: phone.trim() || null,
                    password,
                    confirmPassword,
                    verificationToken: code,
                });
                finishSignIn(session);
            } else {
                await resetPassword({ email, token: code, newPassword: password, confirmPassword });
                setCode("");
                goTo("login", 0, { tone: "success", key: "authPasswordUpdated" });
            }
        });
    };

    const submitLogin = (event) => {
        event.preventDefault();
        run(async () => finishSignIn(await login({ email: email.trim(), password })));
    };

    function finishSignIn(session) {
        const returnPath = location.state?.from;
        const isAdmin = session?.roles?.some((role) => String(role).toLowerCase() === "admin");
        navigate(
            typeof returnPath === "string" && returnPath.startsWith("/") && !returnPath.startsWith("//")
                ? returnPath
                : isAdmin ? "/admin" : "/",
        );
    }

    // ---------------------------------------------------------------- texts per step

    const titles = {
        credentials: [t("authLoginTitle"), t("authLoginText")],
        email: isRegister ? [t("authRegisterTitle"), t("authRegisterText")] : [t("authResetTitle"), t("authResetRequestText")],
        code: [t("authCodeTitle"), format(t("authCodeText"), { email })],
        details: [t("authDetailsTitle"), t("authDetailsText")],
        password: [t("authNewPasswordTitle"), t("authNewPasswordText")],
    };
    const [title, subtitle] = titles[step];
    const stepLabels = isRegister
        ? [t("authStepEmail"), t("authStepCode"), t("authStepDetails")]
        : [t("authStepEmail"), t("authStepCode"), t("authStepPassword")];

    const slide = reduceMotion
        ? { initial: { opacity: 0 }, animate: { opacity: 1 }, exit: { opacity: 0 } }
        : {
            initial: { opacity: 0, x: 36 * direction },
            animate: { opacity: 1, x: 0 },
            exit: { opacity: 0, x: -36 * direction },
        };

    // ---------------------------------------------------------------- step bodies

    const emailInput = (
        <Field label={t("authEmail")} icon={Mail}>
            <input
                className={fieldClassName}
                type="email"
                autoComplete="email"
                placeholder={isRegister ? "ad@gmail.com" : "ad@example.com"}
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                maxLength={256}
                required
                autoFocus
            />
        </Field>
    );

    const bodies = {
        credentials: (
            <form className="space-y-4" onSubmit={submitLogin}>
                {emailInput}
                <PasswordField
                    label={t("authPassword")}
                    value={password}
                    onChange={setPassword}
                    visible={passwordVisible}
                    onToggle={() => setPasswordVisible((visible) => !visible)}
                    autoComplete="current-password"
                    placeholder={t("authPasswordPlaceholder")}
                    t={t}
                />
                <button
                    type="button"
                    className="text-sm font-semibold text-[#8b6a40] hover:underline"
                    onClick={() => goTo("reset", 0)}
                >
                    {t("authForgotPassword")}
                </button>
                <SubmitButton busy={busy} t={t}>{t("authSubmitLogin")}</SubmitButton>
            </form>
        ),

        email: (
            <form className="space-y-4" onSubmit={sendCode}>
                {emailInput}
                <SubmitButton busy={busy} t={t}>{t("authSubmitSendCode")}</SubmitButton>
                {!isRegister && (
                    <button type="button" className="text-sm font-semibold text-[#8b6a40] hover:underline" onClick={() => goTo("login", 0)}>
                        {t("authBackToLogin")}
                    </button>
                )}
            </form>
        ),

        code: (
            <form className="space-y-5" onSubmit={(event) => { event.preventDefault(); checkCode(); }}>
                <div className="flex items-center gap-3 rounded-xl bg-[#f8f5ef] px-4 py-3">
                    <span className="grid size-9 shrink-0 place-items-center rounded-full bg-[#ebe2d3] text-[#8b6a40]">
                        <MailCheck size={18} />
                    </span>
                    <span className="min-w-0 truncate text-sm font-semibold text-[#292725]">{email}</span>
                    <button
                        type="button"
                        onClick={() => goTo(flow, 0)}
                        className="ml-auto shrink-0 text-xs font-semibold text-[#8b6a40] hover:underline"
                    >
                        {t("authChangeEmail")}
                    </button>
                </div>

                <OtpInput
                    key={codeInvalid}
                    value={code}
                    onChange={setCode}
                    onComplete={checkCode}
                    disabled={busy}
                    invalid={codeInvalid > 0 && code === ""}
                    ariaLabel={t("authCodeAria")}
                />

                <SpamHint />

                <SubmitButton busy={busy} t={t}>{t("authVerifyCode")}</SubmitButton>

                <div className="flex items-center justify-between text-sm">
                    <button type="button" onClick={() => goTo(flow, 0)} className="inline-flex items-center gap-1 font-semibold text-[#77726b] hover:text-[#292725]">
                        <ArrowLeft size={15} /> {t("authBack")}
                    </button>
                    <button
                        type="button"
                        onClick={() => sendCode()}
                        disabled={busy || resendSeconds > 0}
                        className="font-semibold text-[#8b6a40] hover:underline disabled:cursor-not-allowed disabled:text-[#b3ada3] disabled:no-underline"
                    >
                        {resendSeconds > 0 ? format(t("authResendIn"), { seconds: resendSeconds }) : t("authResendCode")}
                    </button>
                </div>
            </form>
        ),

        details: (
            <form className="space-y-4" onSubmit={submitPasswordStep}>
                <Field label={t("authFullName")} icon={UserRound}>
                    <input
                        className={fieldClassName}
                        autoComplete="name"
                        placeholder={t("authFullNamePlaceholder")}
                        value={fullName}
                        onChange={(event) => setFullName(event.target.value)}
                        minLength={2}
                        maxLength={100}
                        required
                        autoFocus
                    />
                </Field>
                <Field label={t("authPhone")} hint={t("authOptional")} icon={Phone}>
                    <input
                        className={fieldClassName}
                        type="tel"
                        autoComplete="tel"
                        placeholder="+994 50 123 45 67"
                        value={phone}
                        onChange={(event) => setPhone(event.target.value)}
                    />
                </Field>
                <PasswordField
                    label={t("authPassword")}
                    value={password}
                    onChange={setPassword}
                    visible={passwordVisible}
                    onToggle={() => setPasswordVisible((visible) => !visible)}
                    autoComplete="new-password"
                    placeholder={t("authPasswordPlaceholder")}
                    t={t}
                />
                <PasswordStrength password={password} t={t} />
                <PasswordField
                    label={t("authConfirmPassword")}
                    value={confirmPassword}
                    onChange={setConfirmPassword}
                    visible={passwordVisible}
                    onToggle={() => setPasswordVisible((visible) => !visible)}
                    autoComplete="new-password"
                    placeholder={t("authConfirmPasswordPlaceholder")}
                    t={t}
                />
                <SubmitButton busy={busy} t={t}>{t("authSubmitRegister")}</SubmitButton>
                <p className="text-center text-xs leading-5 text-[#6d6964]">
                    {t("authPrivacyNotice")}{" "}
                    <Link to="/privacy" target="_blank" className="font-semibold text-[#9a794f] underline underline-offset-2">
                        {t("authPrivacyLink")}
                    </Link>
                </p>
            </form>
        ),

        password: (
            <form className="space-y-4" onSubmit={submitPasswordStep}>
                <PasswordField
                    label={t("authNewPassword")}
                    value={password}
                    onChange={setPassword}
                    visible={passwordVisible}
                    onToggle={() => setPasswordVisible((visible) => !visible)}
                    autoComplete="new-password"
                    placeholder={t("authPasswordPlaceholder")}
                    t={t}
                    autoFocus
                />
                <PasswordStrength password={password} t={t} />
                <PasswordField
                    label={t("authConfirmPassword")}
                    value={confirmPassword}
                    onChange={setConfirmPassword}
                    visible={passwordVisible}
                    onToggle={() => setPasswordVisible((visible) => !visible)}
                    autoComplete="new-password"
                    placeholder={t("authConfirmPasswordPlaceholder")}
                    t={t}
                />
                <SubmitButton busy={busy} t={t}>{t("authSubmitReset")}</SubmitButton>
            </form>
        ),
    };

    return (
        <main className="min-h-screen bg-[#f4f2ee] px-4 py-5 sm:px-8 sm:py-7">
            <div className="mx-auto flex max-w-[1120px] items-center justify-between">
                <Link to="/" aria-label={t("authHomeAria")} className="inline-flex items-center">
                    <img src={logo} alt="Arsa Durağı" className="h-14 w-[126px] object-contain" />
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
                    <motion.img
                        src="https://images.unsplash.com/photo-1500382017468-9049fed747ef?auto=format&fit=crop&w=1400&q=85"
                        alt=""
                        className="absolute inset-0 -z-20 size-full object-cover"
                        initial={reduceMotion ? false : { scale: 1.08 }}
                        animate={{ scale: 1 }}
                        transition={{ duration: 1.6, ease: [0.22, 1, 0.36, 1] }}
                    />
                    <div className="absolute inset-0 -z-10 bg-gradient-to-t from-[#171815]/95 via-[#171815]/55 to-[#171815]/20" />
                    <motion.div
                        className="absolute right-8 top-8 hidden size-40 rounded-full border border-white/15 lg:block"
                        animate={reduceMotion ? undefined : { rotate: 360 }}
                        transition={{ duration: 60, repeat: Infinity, ease: "linear" }}
                    />
                    <div className="absolute right-16 top-16 hidden size-24 rounded-full border border-white/10 lg:block" />

                    <motion.div
                        initial={reduceMotion ? false : { opacity: 0, y: 18 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.7, delay: 0.15, ease: [0.22, 1, 0.36, 1] }}
                    >
                        <div className="mb-5 inline-flex w-fit items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-2 text-[11px] font-medium text-white/85 backdrop-blur-md">
                            <MapPin size={14} className="text-[#d2b184]" />
                            {t("authBadge")}
                        </div>
                        <h1 className="max-w-md font-display text-4xl leading-[1.05] font-medium sm:text-5xl">
                            {isRegister ? (
                                <>
                                    {t("authHeroRegister1")}
                                    <br />
                                    <span className="italic text-[#d2b184]">{t("authHeroRegister2")}</span>{" "}
                                    {t("authHeroRegister3")}
                                </>
                            ) : (
                                <>
                                    {t("authHeroLogin1")}
                                    <br />
                                    <span className="italic text-[#d2b184]">{t("authHeroLogin2")}</span>
                                </>
                            )}
                        </h1>
                        <p className="mt-4 max-w-sm text-sm leading-6 text-white/70">{t("authHeroText")}</p>
                        <div className="mt-7 hidden items-center gap-2 text-xs text-white/65 lg:flex">
                            <ShieldCheck size={16} className="text-[#d2b184]" />
                            {t("authHeroFooter")}
                        </div>
                    </motion.div>
                </aside>

                <div className="flex items-center justify-center px-6 py-9 sm:px-12 sm:py-12 lg:px-16">
                    <div className="w-full max-w-[420px]">
                        <p className="text-xs font-semibold tracking-[0.19em] text-[#9a794f] uppercase">Arsa Durağı</p>

                        {steps.length > 1 && (
                            <div className="mt-5">
                                <StepIndicator steps={stepLabels.map((label) => ({ label }))} current={stepIndex} />
                            </div>
                        )}

                        <AnimatePresence mode="wait" initial={false} custom={direction}>
                            <motion.div
                                key={`${flow}-${step}`}
                                {...slide}
                                transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
                            >
                                <h2 className="mt-5 font-display text-[36px] leading-tight font-medium text-[#292725] sm:text-[42px]">
                                    {title}
                                </h2>
                                <p className="mt-2 text-sm leading-6 text-[#77726b]">{subtitle}</p>

                                <AnimatePresence>
                                    {message && (
                                        <motion.p
                                            key={message.key}
                                            role={message.tone === "error" ? "alert" : "status"}
                                            initial={{ opacity: 0, height: 0, marginTop: 0 }}
                                            animate={{ opacity: 1, height: "auto", marginTop: 20 }}
                                            exit={{ opacity: 0, height: 0, marginTop: 0 }}
                                            className={`flex items-start gap-2 overflow-hidden rounded-xl px-4 py-3 text-xs leading-5 ${message.tone === "error"
                                                ? "bg-red-50 text-red-700"
                                                : "bg-emerald-50 text-emerald-800"}`}
                                        >
                                            {message.tone === "success" && <CheckCircle2 size={16} className="mt-px shrink-0" />}
                                            {t(message.key)}
                                        </motion.p>
                                    )}
                                </AnimatePresence>

                                <div className="mt-6">{bodies[step]}</div>
                            </motion.div>
                        </AnimatePresence>

                        {(flow === "login" || (isRegister && stepIndex === 0)) && (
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

                        <p className="mt-8 text-center text-[11px] leading-5 text-[#aaa59d]">{t("authTerms")}</p>
                    </div>
                </div>
            </section>
        </main>
    );
}

export default function AuthRoute({ mode }) {
    return <AuthPage key={mode} mode={mode} />;
}
