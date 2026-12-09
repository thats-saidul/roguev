// client/src/components/PasswordField.jsx
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Check, Eye, EyeOff, X } from "lucide-react";
import { checkPassword } from "../lib/password";

const LEVEL_COLORS = {
  weak: "bg-red-500",
  fair: "bg-amber-500",
  good: "bg-lime-500",
  strong: "bg-green-600",
};
const LEVEL_TEXT = {
  weak: "text-red-600",
  fair: "text-amber-600",
  good: "text-lime-700",
  strong: "text-green-700",
};

// Strength bar + list of rules. Required rules first, then tips for a stronger password.
export function PasswordStrength({ password }) {
  const { t } = useTranslation();
  if (!password) return null;
  const { checks, level, score } = checkPassword(password);

  return (
    <div className="space-y-2 pt-1 text-xs" aria-live="polite">
      <div className="flex items-center gap-3">
        <div className="grid flex-1 grid-cols-4 gap-1">
          {[1, 2, 3, 4].map((i) => (
            <span
              key={i}
              className={`h-1.5 rounded-full ${i <= score ? LEVEL_COLORS[level] : "bg-gray-200"}`}
            />
          ))}
        </div>
        <span className={`font-semibold ${LEVEL_TEXT[level]}`}>
          {t(`auth.strength.${level}`)}
        </span>
      </div>
      <ul className="grid gap-x-4 gap-y-1 sm:grid-cols-2">
        {checks.map((c) => (
          <li
            key={c.key}
            className={`flex items-center gap-1.5 ${
              c.ok
                ? "text-green-700"
                : c.required
                  ? "text-red-600"
                  : "text-gray-500"
            }`}
          >
            {c.ok ? <Check size={14} /> : <X size={14} />}
            {t(`auth.tips.${c.key}`)}
            {!c.required && !c.ok && (
              <span className="text-gray-400">({t("auth.optional")})</span>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}

// Password box with a show/hide eye button. Pass className to match the form style.
export function PasswordInput({ className = "", ...props }) {
  const { t } = useTranslation();
  const [visible, setVisible] = useState(false);

  return (
    <div className="relative">
      <input
        {...props}
        type={visible ? "text" : "password"}
        className={`${className} pr-12`}
      />
      <button
        type="button"
        onClick={() => setVisible((v) => !v)}
        aria-label={visible ? t("auth.hide") : t("auth.show")}
        className="absolute inset-y-0 right-0 flex w-12 items-center justify-center text-gray-400 hover:text-ink"
      >
        {visible ? <EyeOff size={18} /> : <Eye size={18} />}
      </button>
    </div>
  );
}
