import { useEffect, useState } from "react";
import { MailCheck, Trash2 } from "lucide-react";
import { confirmEmailChange, deleteMyAccount, requestEmailChange } from "../../services/api.js";
import { format } from "../../i18n/listingTranslations.js";
import SpamHint from "../SpamHint.jsx";

const RESEND_SECONDS = 60;
const GMAIL = /^[^@\s+]+@gmail\.com$/i; // no "+" aliases: the API refuses them

const inputClass =
    "h-12 w-full rounded-xl border border-[#e4e8e1] bg-[#f8f9f6] px-4 text-sm text-[#243b30] outline-none transition focus:border-[#a58b60] focus:bg-white focus:ring-4 focus:ring-[#a58b60]/10";

function Notice({ tone, children }) {
    if (!children) return null;
    const colors = tone === "error"
        ? "border-red-200 bg-red-50 text-red-700"
        : "border-emerald-200 bg-emerald-50 text-emerald-800";
    return <p role={tone === "error" ? "alert" : "status"} className={`mt-4 rounded-xl border px-4 py-3 text-sm ${colors}`}>{children}</p>;
}

/** Counts down once a second while above zero. */
function useCountdown() {
    const [seconds, setSeconds] = useState(0);
    useEffect(() => {
        if (seconds <= 0) return undefined;
        const timer = window.setTimeout(() => setSeconds((value) => value - 1), 1000);
        return () => window.clearTimeout(timer);
    }, [seconds]);
    return [seconds, setSeconds];
}

function EmailChangeCard({ t, onChanged }) {
    const [newEmail, setNewEmail] = useState("");
    const [code, setCode] = useState("");
    const [sentTo, setSentTo] = useState("");
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");
    const [cooldown, setCooldown] = useCountdown();

    const sendCode = async () => {
        const address = newEmail.trim().toLowerCase();
        setError("");
        setSuccess("");
        if (!GMAIL.test(address)) {
            setError(t("gmailOnly"));
            return;
        }
        setBusy(true);
        try {
            await requestEmailChange(address);
            setSentTo(address);
            setCooldown(RESEND_SECONDS);
        } catch (err) {
            setError(err.message);
        } finally {
            setBusy(false);
        }
    };

    const confirm = async (event) => {
        event.preventDefault();
        setBusy(true);
        setError("");
        try {
            const user = await confirmEmailChange(sentTo, code.trim());
            onChanged(user);
            setSuccess(t("emailChanged"));
            setSentTo("");
            setNewEmail("");
            setCode("");
        } catch (err) {
            setError(err.message);
        } finally {
            setBusy(false);
        }
    };

    return (
        <section className="rounded-2xl border border-[#e4e8e1] p-5 sm:p-6">
            <h3 className="flex items-center gap-2 font-bold text-[#263e32]">
                <MailCheck size={19} className="text-[#a58b60]" /> {t("changeEmailTitle")}
            </h3>
            <p className="mt-1 text-xs leading-relaxed text-[#7d877f]">{t("changeEmailText")}</p>

            <form onSubmit={confirm} className="mt-4 space-y-3">
                <label className="block text-sm font-semibold text-[#34453d]">
                    {t("newEmailLabel")}
                    <div className="mt-2 flex flex-col gap-2 sm:flex-row">
                        <input
                            type="email"
                            autoComplete="email"
                            placeholder="example@gmail.com"
                            value={newEmail}
                            onChange={(event) => setNewEmail(event.target.value)}
                            className={inputClass}
                        />
                        <button
                            type="button"
                            onClick={sendCode}
                            disabled={busy || cooldown > 0 || !newEmail.trim()}
                            className="h-12 shrink-0 rounded-xl border border-[#d8ded5] px-4 text-sm font-semibold text-[#234535] transition hover:bg-[#f1f4ef] disabled:opacity-50"
                        >
                            {cooldown > 0 ? format(t("resendIn"), { seconds: cooldown }) : t("sendCode")}
                        </button>
                    </div>
                </label>

                {sentTo && (
                    <>
                        <p className="text-xs text-[#5d6b62]">{format(t("codeSentTo"), { email: sentTo })}</p>
                        <SpamHint />
                        <label className="block text-sm font-semibold text-[#34453d]">
                            {t("codeLabel")}
                            <div className="mt-2 flex flex-col gap-2 sm:flex-row">
                                <input
                                    inputMode="numeric"
                                    autoComplete="one-time-code"
                                    maxLength={6}
                                    pattern="[0-9]{6}"
                                    required
                                    value={code}
                                    onChange={(event) => setCode(event.target.value.replace(/\D/g, ""))}
                                    className={`${inputClass} tracking-[0.4em]`}
                                />
                                <button
                                    type="submit"
                                    disabled={busy || code.length !== 6}
                                    className="h-12 shrink-0 rounded-xl bg-[#234535] px-5 text-sm font-semibold text-white disabled:opacity-50"
                                >
                                    {t("confirmEmailChange")}
                                </button>
                            </div>
                        </label>
                    </>
                )}
            </form>

            <Notice tone="error">{error}</Notice>
            <Notice tone="success">{success}</Notice>
        </section>
    );
}

function DeleteAccountCard({ t, onDeleted }) {
    const [open, setOpen] = useState(false);
    const [password, setPassword] = useState("");
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");

    const remove = async (event) => {
        event.preventDefault();
        if (!window.confirm(t("deleteAccountConfirm"))) return;
        setBusy(true);
        setError("");
        try {
            await deleteMyAccount(password);
            onDeleted();
        } catch (err) {
            setError(err.message);
            setBusy(false);
        }
    };

    return (
        <section className="rounded-2xl border border-red-200 bg-red-50/40 p-5 sm:p-6">
            <h3 className="flex items-center gap-2 font-bold text-red-800">
                <Trash2 size={19} /> {t("deleteAccountTitle")}
            </h3>
            <p className="mt-1 text-xs leading-relaxed text-red-900/70">{t("deleteAccountText")}</p>

            {!open ? (
                <button
                    type="button"
                    onClick={() => setOpen(true)}
                    className="mt-4 rounded-xl border border-red-300 px-4 py-2.5 text-sm font-semibold text-red-700 transition hover:bg-red-100"
                >
                    {t("deleteAccountButton")}
                </button>
            ) : (
                <form onSubmit={remove} className="mt-4 flex flex-col gap-2 sm:flex-row sm:items-end">
                    <label className="block flex-1 text-sm font-semibold text-red-900">
                        {t("passwordToConfirm")}
                        <input
                            type="password"
                            autoComplete="current-password"
                            required
                            value={password}
                            onChange={(event) => setPassword(event.target.value)}
                            className={`${inputClass} mt-2`}
                        />
                    </label>
                    <button
                        type="button"
                        onClick={() => { setOpen(false); setPassword(""); setError(""); }}
                        className="h-12 rounded-xl border border-[#e4e8e1] bg-white px-4 text-sm font-semibold text-[#34453d]"
                    >
                        {t("cancel")}
                    </button>
                    <button
                        type="submit"
                        disabled={busy || !password}
                        className="h-12 rounded-xl bg-red-700 px-5 text-sm font-semibold text-white disabled:opacity-50"
                    >
                        {busy ? t("deleting") : t("deleteAccountButton")}
                    </button>
                </form>
            )}

            <Notice tone="error">{error}</Notice>
        </section>
    );
}

/** E-mail change (with a code sent to the new address) and account deletion, under the profile form. */
export default function AccountActions({ t, onEmailChanged, onDeleted }) {
    return (
        <div className="mt-8 space-y-5 border-t border-[#edf0ea] pt-8">
            <EmailChangeCard t={t} onChanged={onEmailChanged} />
            <DeleteAccountCard t={t} onDeleted={onDeleted} />
        </div>
    );
}
