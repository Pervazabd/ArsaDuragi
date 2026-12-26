import { useEffect, useRef } from "react";
import { ChevronLeft, ChevronRight, X } from "lucide-react";

const SWIPE_MIN_PX = 50;

/**
 * Full-screen photo viewer: arrows / Escape on the keyboard, swipe left-right on touch screens,
 * a click on the dark background closes it. The page behind does not scroll while it is open.
 */
function PhotoLightbox({ photos, index, onIndexChange, onClose, labels }) {
    const closeRef = useRef(null);
    const swipeStart = useRef(null);
    const count = photos.length;

    const show = (step) => onIndexChange((index + step + count) % count);

    useEffect(() => {
        const root = document.documentElement;
        const previousOverflow = root.style.overflow;
        const previousFocus = document.activeElement;
        root.style.overflow = "hidden";
        closeRef.current?.focus();

        return () => {
            root.style.overflow = previousOverflow;
            if (previousFocus instanceof HTMLElement) previousFocus.focus();
        };
    }, []);

    useEffect(() => {
        const onKey = (event) => {
            if (event.key === "Escape") onClose();
            else if (event.key === "ArrowLeft" && count > 1) onIndexChange((index - 1 + count) % count);
            else if (event.key === "ArrowRight" && count > 1) onIndexChange((index + 1) % count);
        };
        window.addEventListener("keydown", onKey);
        return () => window.removeEventListener("keydown", onKey);
    }, [index, count, onClose, onIndexChange]);

    const onPointerDown = (event) => {
        swipeStart.current = { x: event.clientX, y: event.clientY };
    };

    const onPointerUp = (event) => {
        const start = swipeStart.current;
        swipeStart.current = null;
        if (!start || count < 2) return;
        const dx = event.clientX - start.x;
        const dy = event.clientY - start.y;
        if (Math.abs(dx) >= SWIPE_MIN_PX && Math.abs(dx) > Math.abs(dy)) show(dx < 0 ? 1 : -1);
    };

    return (
        <div
            role="dialog"
            aria-modal="true"
            aria-label={labels.dialog}
            className="fixed inset-0 z-[100] flex flex-col bg-black/95 text-white"
            onClick={(event) => {
                if (event.target === event.currentTarget) onClose();
            }}
        >
            <div className="flex shrink-0 items-center justify-between px-4 py-3 sm:px-6">
                <span className="text-sm font-semibold text-white/80" aria-live="polite">
                    {index + 1} / {count}
                </span>
                <button
                    ref={closeRef}
                    type="button"
                    onClick={onClose}
                    aria-label={labels.close}
                    className="grid size-11 place-items-center rounded-full bg-white/10 transition hover:bg-white/20"
                >
                    <X size={22} />
                </button>
            </div>

            <div
                className="relative flex min-h-0 flex-1 touch-pan-y items-center justify-center px-2 pb-6 select-none sm:px-16"
                onPointerDown={onPointerDown}
                onPointerUp={onPointerUp}
                onPointerCancel={() => {
                    swipeStart.current = null;
                }}
                onClick={(event) => {
                    if (event.target === event.currentTarget) onClose();
                }}
            >
                <img
                    key={photos[index]}
                    src={photos[index]}
                    alt={labels.photo(index)}
                    draggable={false}
                    className="max-h-full max-w-full rounded-lg object-contain"
                />

                {count > 1 && (
                    <>
                        <button
                            type="button"
                            onClick={() => show(-1)}
                            aria-label={labels.previous}
                            className="absolute top-1/2 left-2 hidden size-12 -translate-y-1/2 place-items-center rounded-full bg-white/10 transition hover:bg-white/20 sm:grid"
                        >
                            <ChevronLeft size={26} />
                        </button>
                        <button
                            type="button"
                            onClick={() => show(1)}
                            aria-label={labels.next}
                            className="absolute top-1/2 right-2 hidden size-12 -translate-y-1/2 place-items-center rounded-full bg-white/10 transition hover:bg-white/20 sm:grid"
                        >
                            <ChevronRight size={26} />
                        </button>
                    </>
                )}
            </div>
        </div>
    );
}

export default PhotoLightbox;
