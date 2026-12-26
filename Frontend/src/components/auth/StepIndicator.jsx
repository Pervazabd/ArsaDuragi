import { Check } from "lucide-react";
import { motion } from "framer-motion";

/** "1 E-mail — 2 Code — 3 Details" with the done steps ticked and an animated bar between them. */
export default function StepIndicator({ steps, current }) {
    return (
        <ol className="flex items-center gap-2" aria-label={steps.map((step) => step.label).join(" › ")}>
            {steps.map((step, index) => {
                const done = index < current;
                const active = index === current;
                return (
                    <li key={step.label} className="flex flex-1 items-center gap-2 last:flex-none" aria-current={active ? "step" : undefined}>
                        <span className="flex items-center gap-2">
                            <motion.span
                                initial={false}
                                animate={{ scale: active ? 1.08 : 1, backgroundColor: done || active ? "#292725" : "#ebe8e2" }}
                                transition={{ type: "spring", stiffness: 380, damping: 24 }}
                                className={`grid size-7 shrink-0 place-items-center rounded-full text-xs font-semibold ${done || active ? "text-white" : "text-[#8f8a82]"}`}
                            >
                                {done ? <Check size={14} strokeWidth={3} /> : index + 1}
                            </motion.span>
                            <span className={`hidden text-xs font-semibold sm:inline ${active ? "text-[#292725]" : "text-[#9a958c]"}`}>
                                {step.label}
                            </span>
                        </span>
                        {index < steps.length - 1 && (
                            <span className="relative h-0.5 flex-1 overflow-hidden rounded-full bg-[#ebe8e2]">
                                <motion.span
                                    initial={false}
                                    animate={{ scaleX: done ? 1 : 0 }}
                                    transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
                                    className="absolute inset-0 origin-left rounded-full bg-[#b99561]"
                                />
                            </span>
                        )}
                    </li>
                );
            })}
        </ol>
    );
}
