import { Check, X } from "lucide-react";
import { motion } from "framer-motion";
import { passwordChecks } from "../../utils/passwordRules.js";

const COLORS = ["#e5484d", "#e5484d", "#f5a524", "#9a794f", "#2f9e6e"];

export default function PasswordStrength({ password, t }) {
    const checks = passwordChecks(password);
    const score = Object.values(checks).filter(Boolean).length;
    const rules = [
        ["length", t("authPwLength")],
        ["upper", t("authPwUpper")],
        ["lower", t("authPwLower")],
        ["digit", t("authPwDigit")],
    ];

    return (
        <div className="space-y-2" aria-live="polite">
            <div className="flex gap-1.5">
                {[0, 1, 2, 3].map((index) => (
                    <span key={index} className="h-1.5 flex-1 overflow-hidden rounded-full bg-[#ebe8e2]">
                        <motion.span
                            initial={false}
                            animate={{ scaleX: index < score ? 1 : 0, backgroundColor: COLORS[score] }}
                            transition={{ duration: 0.3 }}
                            className="block h-full origin-left rounded-full"
                        />
                    </span>
                ))}
            </div>
            <ul className="grid grid-cols-2 gap-x-3 gap-y-1">
                {rules.map(([key, label]) => (
                    <li key={key} className={`flex items-center gap-1.5 text-[11px] transition-colors ${checks[key] ? "text-[#2f7d58]" : "text-[#9a958c]"}`}>
                        {checks[key] ? <Check size={12} strokeWidth={3} /> : <X size={12} />}
                        {label}
                    </li>
                ))}
            </ul>
        </div>
    );
}
