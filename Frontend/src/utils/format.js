/** 180000 -> "180.000" (thousands grouped with dots, as on the rest of the site). */
export function formatPrice(price) {
    return new Intl.NumberFormat("tr-TR").format(price);
}
