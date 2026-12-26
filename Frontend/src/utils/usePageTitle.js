import { useEffect } from "react";

const SITE_NAME = "Arsa Durağı";
const DEFAULT_TITLE = "Arsa Durağı — Doğru Adres, Doğru Seçim";

/** Sets the browser tab / search-result title for the current page; restores the default on leave. */
export function usePageTitle(title) {
    useEffect(() => {
        document.title = title ? `${title} — ${SITE_NAME}` : DEFAULT_TITLE;
        return () => {
            document.title = DEFAULT_TITLE;
        };
    }, [title]);
}
