/** The same password rules as the backend (8+ chars, upper, lower, digit). */
export function passwordChecks(password) {
    return {
        length: password.length >= 8,
        upper: /[A-Z]/.test(password),
        lower: /[a-z]/.test(password),
        digit: /[0-9]/.test(password),
    };
}

export const isStrongPassword = (password) => Object.values(passwordChecks(password)).every(Boolean);
