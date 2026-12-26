import { MailWarning } from "lucide-react";
import { useI18n } from "../i18n/i18nCore.js";

/** Shown wherever a code was just e-mailed: Gmail sometimes files these mails under Spam. */
export default function SpamHint({ className = "" }) {
    const { t } = useI18n();
    const [before, rest = ""] = t("spamHintText").split("<b>");
    const [bold, after = ""] = rest.split("</b>");

    return (
        <div role="note" className={`flex gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs leading-5 text-amber-900 ${className}`}>
            <MailWarning size={18} className="mt-0.5 shrink-0 text-amber-600" aria-hidden="true" />
            <p>
                <strong className="block text-[13px]">{t("spamHintTitle")}</strong>
                {before}
                {bold && <strong>{bold}</strong>}
                {after}
            </p>
        </div>
    );
}
