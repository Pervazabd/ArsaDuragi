import { useRouteError } from "react-router-dom";
import { useI18n } from "../i18n/i18nCore.js";

// After a new deploy the old page's JavaScript files (with the old content hashes) no longer exist. A visitor who
// still has the old page open then gets a failed import when opening another page: reloading fetches the new build.
const CHUNK_ERROR = /dynamically imported module|Importing a module script failed|Loading (CSS )?chunk|module script/i;
const RELOAD_KEY = "arsaDuragi.chunkReloadAt";
const RELOAD_COOLDOWN_MS = 10_000;

const TEXT = {
    az: { title: "Səhifə yüklənmədi", body: "Gözlənilməz xəta baş verdi. Səhifəni yeniləyin.", reload: "Yenilə", home: "Ana səhifə" },
    tr: { title: "Sayfa yüklenemedi", body: "Beklenmeyen bir hata oluştu. Sayfayı yenileyin.", reload: "Yenile", home: "Ana sayfa" },
    en: { title: "The page could not be loaded", body: "Something went wrong. Please reload the page.", reload: "Reload", home: "Home" },
    de: { title: "Die Seite konnte nicht geladen werden", body: "Ein unerwarteter Fehler ist aufgetreten. Bitte laden Sie die Seite neu.", reload: "Neu laden", home: "Startseite" },
    es: { title: "No se pudo cargar la página", body: "Se produjo un error inesperado. Vuelve a cargar la página.", reload: "Recargar", home: "Inicio" },
    ru: { title: "Не удалось загрузить страницу", body: "Произошла непредвиденная ошибка. Обновите страницу.", reload: "Обновить", home: "На главную" },
};

/** Reloads once for a missing build file; true when a reload was started. */
function reloadForNewBuild(error) {
    if (!CHUNK_ERROR.test(String(error?.message ?? error ?? ""))) return false;
    try {
        const last = Number(sessionStorage.getItem(RELOAD_KEY) || 0);
        if (Date.now() - last < RELOAD_COOLDOWN_MS) return false; // already tried: show the message instead of looping
        sessionStorage.setItem(RELOAD_KEY, String(Date.now()));
    } catch {
        return false;
    }
    window.location.reload();
    return true;
}

export default function RouteError() {
    const error = useRouteError();
    const { language } = useI18n();
    const text = TEXT[language] ?? TEXT.tr;

    if (reloadForNewBuild(error)) return null;

    return (
        <main role="alert" className="grid min-h-[70vh] place-items-center px-6 text-center">
            <div>
                <h1 className="text-2xl font-semibold">{text.title}</h1>
                <p className="mt-2 text-slate-600">{text.body}</p>
                <div className="mt-6 flex justify-center gap-3">
                    <button
                        type="button"
                        onClick={() => window.location.reload()}
                        className="rounded-lg bg-emerald-700 px-5 py-2.5 font-medium text-white hover:bg-emerald-800"
                    >
                        {text.reload}
                    </button>
                    <a href="/" className="rounded-lg border border-slate-300 px-5 py-2.5 font-medium hover:bg-slate-50">
                        {text.home}
                    </a>
                </div>
            </div>
        </main>
    );
}
