import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { adminTranslations } from "../i18n/adminTranslations.js";

// Every L("...") text used in the admin pages must be translated, otherwise it shows in Turkish.
const adminDir = join(import.meta.dirname, "..", "pages", "admin");
const keys = new Set();
for (const file of readdirSync(adminDir).filter((name) => name.endsWith(".jsx"))) {
    const source = readFileSync(join(adminDir, file), "utf8");
    for (const match of source.matchAll(/L\((["'])((?:\.|(?!\1).)*)\1/g)) keys.add(match[2].replace(/\\"/g, '"'));
}

describe("admin translations", () => {
    it("found the texts", () => expect(keys.size).toBeGreaterThan(100));

    it.each(["az", "en", "de", "es", "ru"])("cover every admin text in %s", (language) => {
        const missing = [...keys].filter((key) => !(key in adminTranslations[language]));
        expect(missing).toEqual([]);
    });
});
