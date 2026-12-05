// client/src/components/LanguageSwitcher.jsx
import { useTranslation } from "react-i18next";

const LANGUAGES = ["en", "bn"];

// Each button shows its label in its own language ("EN" and the Bangla short name),
// taken from that language's translation file.
export default function LanguageSwitcher({ dark = false }) {
  const { i18n } = useTranslation();
  const current = i18n.resolvedLanguage;

  const base = dark ? "border-white/20" : "border-gray-300";
  const active = dark ? "bg-white text-ink" : "bg-ink text-white";
  const idle = dark
    ? "text-gray-300 hover:bg-white/10"
    : "text-gray-600 hover:bg-gray-100";

  return (
    <div
      className={`inline-flex overflow-hidden rounded-lg border text-xs font-semibold ${base}`}
    >
      {LANGUAGES.map((lng) => (
        <button
          key={lng}
          type="button"
          onClick={() => i18n.changeLanguage(lng)}
          className={`px-2.5 py-1 ${current === lng ? active : idle}`}
          aria-pressed={current === lng}
        >
          {i18n.getFixedT(lng)("language.short")}
        </button>
      ))}
    </div>
  );
}
