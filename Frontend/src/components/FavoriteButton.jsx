import { useRef, useState } from "react";
import { Heart, LoaderCircle } from "lucide-react";
import { useLocation, useNavigate } from "react-router-dom";
import { useFavorites } from "../context/useFavorites.js";
import { useI18n } from "../i18n/I18nContext.jsx";

function FavoriteButton({ propertyId, className = "" }) {
    const { t } = useI18n();
    const { session, favoriteIds, isLoading, error, toggleFavorite } =
        useFavorites();
    const navigate = useNavigate();
    const location = useLocation();
    const pending = useRef(false);
    const [isSaving, setIsSaving] = useState(false);
    const [requestError, setRequestError] = useState("");
    const [animation, setAnimation] = useState(0);

    const id = Number(propertyId);

    if (!Number.isSafeInteger(id) || id <= 0) {
        return null;
    }

    const isFavorite =
        Boolean(session) && favoriteIds.some((value) => Number(value) === id);

    const label = session
        ? t(isFavorite ? "removeFavorite" : "addFavorite")
        : t("loginToFavorite");

    const errorMessage =
        requestError || (session && error ? String(error.message || error) : "");

    async function handleClick(event) {
        event.preventDefault();
        event.stopPropagation();

        if (!session) {
            const { pathname, search, hash } = location;
            navigate("/login", {
                state: { from: `${pathname}${search}${hash}` },
            });
            return;
        }

        if (pending.current || isLoading || error) {
            return;
        }

        pending.current = true;
        setIsSaving(true);
        setRequestError("");

        try {
            await toggleFavorite(id);
            setAnimation((previous) => previous + 1);
        } catch (failure) {
            setRequestError(
                failure?.message || "Favorit statusunu dəyişmək mümkün olmadı.",
            );
        } finally {
            pending.current = false;
            setIsSaving(false);
        }
    }

    return (
        <div className={`relative w-fit ${className}`}>
            <button
                type="button"
                aria-label={label}
                aria-pressed={session ? isFavorite : undefined}
                aria-busy={isSaving}
                disabled={isSaving || Boolean(session && (isLoading || error))}
                onClick={handleClick}
                className={`grid size-11 place-items-center rounded-full bg-white/95
                    shadow-lg ring-1 ring-black/10 backdrop-blur-sm hover:bg-white
                    focus-visible:outline-2 focus-visible:outline-offset-4
                    focus-visible:outline-[#a35e46] disabled:opacity-70
                    motion-safe:transition motion-safe:enabled:hover:scale-105
                    motion-safe:enabled:active:scale-95
                    ${isFavorite ? "text-rose-700" : "text-[#79543c]"}`}
            >
                {isSaving ? (
                    <LoaderCircle
                        size={19}
                        className="motion-safe:animate-spin"
                        aria-hidden="true"
                    />
                ) : (
                    <Heart
                        key={animation}
                        size={20}
                        fill={isFavorite ? "currentColor" : "none"}
                        className={animation > 0 ? "favorite-pop" : undefined}
                        aria-hidden="true"
                    />
                )}
            </button>

            {errorMessage && (
                <p
                    role="alert"
                    className="absolute right-0 top-full z-20 mt-2 w-48 break-words
                        rounded-xl bg-white px-3 py-2 text-xs leading-5
                        text-rose-800 shadow-lg ring-1 ring-rose-100"
                >
                    {errorMessage}
                </p>
            )}
        </div>
    );
}

export default FavoriteButton;