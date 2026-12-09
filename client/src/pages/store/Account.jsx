// client/src/pages/store/Account.jsx
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { LogOut, Package } from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import AccountSettings from "../../components/AccountSettings";

export default function Account() {
  const { t } = useTranslation();
  const { logout } = useAuth();

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-extrabold">{t("account.title")}</h1>
        <div className="flex gap-2">
          <Link
            to="/my-orders"
            className="inline-flex items-center gap-2 rounded-lg bg-ink px-4 py-2 text-sm font-semibold text-white"
          >
            <Package size={16} /> {t("nav.myOrders")}
          </Link>
          <button
            type="button"
            onClick={logout}
            className="inline-flex items-center gap-2 rounded-lg border border-gray-300 px-4 py-2 text-sm font-semibold hover:bg-gray-50"
          >
            <LogOut size={16} /> {t("nav.logout")}
          </button>
        </div>
      </div>
      <AccountSettings canEditEmail />
    </div>
  );
}
