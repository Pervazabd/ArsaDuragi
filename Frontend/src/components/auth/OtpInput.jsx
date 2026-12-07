import { useRef } from "react";

const LENGTH = 6;

/**
 * Six one-digit boxes for the e-mailed code. Typing moves to the next box, Backspace to the previous one,
 * pasting "123456" (or "123 456") fills every box, and onComplete fires once all six digits are present.
 */
export default function OtpInput({ value, onChange, onComplete, disabled = false, invalid = false, ariaLabel }) {
    const inputs = useRef([]);
    const digits = Array.from({ length: LENGTH }, (_, index) => value[index] ?? "");

    const focus = (index) => inputs.current[Math.max(0, Math.min(LENGTH - 1, index))]?.focus();

    const update = (next) => {
        const clean = next.replace(/\D/g, "").slice(0, LENGTH);
        onChange(clean);
        if (clean.length === LENGTH) onComplete?.(clean);
    };

    const handleInput = (index, event) => {
        const typed = event.target.value.replace(/\D/g, "");
        if (!typed) return;
        if (typed.length > 1) {
            // autofill / paste into one box
            update(value.slice(0, index) + typed);
            focus(index + typed.length);
            return;
        }
        const next = digits.slice();
        next[index] = typed;
        update(next.join(""));
        focus(index + 1);
    };

    const handleKeyDown = (index, event) => {
        if (event.key === "Backspace") {
            event.preventDefault();
            const next = digits.slice();
            if (next[index]) {
                next[index] = "";
            } else if (index > 0) {
                next[index - 1] = "";
                focus(index - 1);
            }
            onChange(next.join("").slice(0, LENGTH));
        } else if (event.key === "ArrowLeft") {
            focus(index - 1);
        } else if (event.key === "ArrowRight") {
            focus(index + 1);
        }
    };

    const handlePaste = (event) => {
        const pasted = event.clipboardData.getData("text").replace(/\D/g, "");
        if (!pasted) return;
        event.preventDefault();
        update(pasted);
        focus(pasted.length);
    };

    return (
        <div role="group" aria-label={ariaLabel} className={`flex justify-between gap-2 ${invalid ? "otp-shake" : ""}`}>
            {digits.map((digit, index) => (
                <input
                    key={index}
                    ref={(element) => { inputs.current[index] = element; }}
                    value={digit}
                    onChange={(event) => handleInput(index, event)}
                    onKeyDown={(event) => handleKeyDown(index, event)}
                    onPaste={handlePaste}
                    onFocus={(event) => event.target.select()}
                    inputMode="numeric"
                    autoComplete={index === 0 ? "one-time-code" : "off"}
                    maxLength={LENGTH}
                    autoFocus={index === 0}
                    disabled={disabled}
                    aria-label={`${index + 1}`}
                    className={`h-14 w-full min-w-0 rounded-xl border bg-[#fbfaf8] text-center text-2xl font-semibold text-[#292725] outline-none transition duration-200
                        focus:-translate-y-0.5 focus:border-[#b99561] focus:bg-white focus:shadow-[0_8px_20px_rgba(185,149,97,0.18)] focus:ring-4 focus:ring-[#b99561]/10
                        disabled:opacity-60 sm:h-16
                        ${invalid ? "border-red-300 bg-red-50/60" : digit ? "border-[#cdb48c]" : "border-[#e8e5df]"}`}
                />
            ))}
        </div>
    );
}
