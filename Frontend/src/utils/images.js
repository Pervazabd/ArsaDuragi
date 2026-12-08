// Unsplash (demo and decoration photos) resizes on request: ask for the size the screen really needs instead
// of one huge file. Other images (uploaded listing photos) are returned unchanged.
const RESIZABLE_HOST = "images.unsplash.com";

function resizable(url) {
    try {
        const parsed = new URL(url);
        return parsed.hostname === RESIZABLE_HOST ? parsed : null;
    } catch {
        return null;
    }
}

export function sizedImage(url, width, quality = 75) {
    const parsed = resizable(url);
    if (!parsed) return url;
    parsed.searchParams.set("w", String(width));
    parsed.searchParams.set("q", String(quality));
    parsed.searchParams.set("auto", "format"); // WebP / AVIF for browsers that support them
    return parsed.href;
}

/** "url?w=480 480w, url?w=960 960w" for a resizable image, otherwise undefined (plain src is used). */
export function imageSrcSet(url, widths, quality = 75) {
    if (!resizable(url)) return undefined;
    return widths.map((width) => `${sizedImage(url, width, quality)} ${width}w`).join(", ");
}
