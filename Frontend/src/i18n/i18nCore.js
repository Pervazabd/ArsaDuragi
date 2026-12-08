import { createContext, useContext } from "react";

// Kept apart from I18nContext.jsx so that file exports only the provider component
// (React Fast Refresh then keeps one context object while editing).

export const languages = [
    { value: "az", label: "Azərbaycanca", countryLabel: "Azərbaycan", flag: "🇦🇿", triggerLabel: "AZ" },
    { value: "tr", label: "Türkçe", countryLabel: "Türkiye", flag: "🇹🇷", triggerLabel: "TR" },
    { value: "en", label: "English", countryLabel: "United Kingdom", flag: "🇬🇧", triggerLabel: "EN" },
    { value: "de", label: "Deutsch", countryLabel: "Deutschland", flag: "🇩🇪", triggerLabel: "DE" },
    { value: "es", label: "Español", countryLabel: "España", flag: "🇪🇸", triggerLabel: "ES" },
    { value: "ru", label: "Русский", countryLabel: "Россия", flag: "🇷🇺", triggerLabel: "RU" },
];

export const I18nContext = createContext(null);

export function useI18n() {
    const context = useContext(I18nContext);
    if (!context) throw new Error("useI18n I18nProvider içinde kullanılmalıdır.");
    return context;
}
