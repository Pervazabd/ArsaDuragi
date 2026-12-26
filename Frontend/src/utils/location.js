/** "Merdakan, Bakü" + district + city, without repeating a name the address already contains. */
export function mapQuery(property) {
    let query = (property.address ?? "").trim();
    for (const part of [property.district, property.city]) {
        const name = (part ?? "").trim();
        if (name && !query.toLowerCase().includes(name.toLowerCase())) query = query ? `${query}, ${name}` : name;
    }
    return query;
}

/** The listing's exact point as "lat,lng", or null when it has none. */
export function exactPoint(property) {
    const lat = Number(property?.latitude);
    const lng = Number(property?.longitude);
    if (property?.latitude == null || property?.longitude == null || !Number.isFinite(lat) || !Number.isFinite(lng)) return null;
    return `${lat},${lng}`;
}

/**
 * Reads what an admin pastes from Google Maps: "40.4093, 49.8671", "40.4093 49.8671" or a whole maps link
 * (".../@40.4093,49.8671,15z"). Returns { latitude, longitude }, null for an empty box, or undefined when the
 * text cannot be understood.
 */
export function parseCoordinates(text) {
    const value = String(text ?? "").trim();
    if (!value) return null;

    const match = value.match(/(-?\d{1,2}(?:\.\d+)?)\s*[,\s]\s*(-?\d{1,3}(?:\.\d+)?)/);
    if (!match) return undefined;

    const latitude = Number(match[1]);
    const longitude = Number(match[2]);
    if (Math.abs(latitude) > 90 || Math.abs(longitude) > 180) return undefined;

    return { latitude: Number(latitude.toFixed(6)), longitude: Number(longitude.toFixed(6)) };
}
