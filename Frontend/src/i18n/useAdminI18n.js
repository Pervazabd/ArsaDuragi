import { useI18n } from "./i18nCore.js";
import { adminTranslations } from "./adminTranslations.js";
import { format } from "./listingTranslations.js";

/**
 * Admin panel texts are written in Turkish in the code and used as keys: L("Yeni İlan").
 * Other languages come from adminTranslations; a missing entry simply shows the Turkish text.
 */
export function useAdminI18n() {
    const { language } = useI18n();
    const dictionary = adminTranslations[language] ?? {};
    const L = (text, values) => format(dictionary[text] ?? text, values);
    return { L, language };
}
