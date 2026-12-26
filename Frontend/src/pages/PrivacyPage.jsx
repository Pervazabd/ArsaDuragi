import { ShieldCheck } from "lucide-react";
import { siteInfo } from "../data/siteInfo.js";
import { useI18n } from "../i18n/i18nCore.js";
import { format } from "../i18n/listingTranslations.js";
import { PRIVACY_UPDATED, privacyContent } from "../i18n/privacyContent.js";
import { usePageTitle } from "../utils/usePageTitle.js";

function formatDate(isoDate, language) {
    try {
        return new Intl.DateTimeFormat(language, { dateStyle: "long" }).format(new Date(`${isoDate}T00:00:00`));
    } catch {
        return isoDate;
    }
}

function PrivacyPage() {
    const { language } = useI18n();
    const content = privacyContent[language] ?? privacyContent.az;
    usePageTitle(content.title);

    return (
        <article className="mx-auto max-w-3xl px-5 py-12 sm:px-8 sm:py-16">
            <span className="inline-flex items-center gap-2 text-xs font-semibold tracking-[0.18em] text-ochre uppercase">
                <ShieldCheck size={16} aria-hidden="true" />
                Arsa Durağı
            </span>
            <h1 className="mt-3 font-display text-4xl font-medium text-ink sm:text-5xl">{content.title}</h1>
            <p className="mt-3 text-sm text-muted">
                {format(content.updated, { date: formatDate(PRIVACY_UPDATED, language) })}
            </p>
            <p className="mt-6 text-base leading-8 text-ink/85">{content.intro}</p>

            {content.sections.map((section) => (
                <section key={section.heading} className="mt-10">
                    <h2 className="font-display text-2xl font-medium text-ink sm:text-3xl">{section.heading}</h2>
                    <ul className="mt-4 space-y-3">
                        {section.items.map((item) => (
                            <li key={item} className="flex gap-3 text-sm leading-7 text-muted sm:text-base">
                                <span className="mt-3 size-1.5 shrink-0 rounded-full bg-ochre" aria-hidden="true" />
                                <span>{format(item, { email: siteInfo.email })}</span>
                            </li>
                        ))}
                    </ul>
                </section>
            ))}
        </article>
    );
}

export default PrivacyPage;
