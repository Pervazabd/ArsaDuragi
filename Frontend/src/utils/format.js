/** 180000 -> "180.000" (thousands grouped with dots, as on the rest of the site). */
export function formatPrice(price) {
    return new Intl.NumberFormat("tr-TR").format(price);
}

const DAY_MS = 24 * 60 * 60 * 1000;

/** "3 gün əvvəl" / "3 days ago" / "today" in the given language; empty for a missing or broken date. */
export function timeAgo(value, language, now = Date.now()) {
    const time = value ? new Date(value).getTime() : NaN;
    if (!Number.isFinite(time)) return "";

    const days = Math.max(0, Math.floor((now - time) / DAY_MS));
    let format;
    try {
        format = new Intl.RelativeTimeFormat(language, { numeric: "auto" });
    } catch {
        format = new Intl.RelativeTimeFormat("en", { numeric: "auto" });
    }

    if (days < 30) return format.format(-days, "day");
    if (days < 365) return format.format(-Math.floor(days / 30), "month");
    return format.format(-Math.floor(days / 365), "year");
}
