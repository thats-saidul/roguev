// client/src/pages/NotFound.jsx
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";

export default function NotFound() {
  const { t } = useTranslation();
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-3 text-center">
      <p className="text-6xl font-black">404</p>
      <p className="text-gray-500">{t("notFound.text")}</p>
      <Link to="/" className="font-semibold text-accent">
        {t("notFound.back")}
      </Link>
    </div>
  );
}
