// client/src/components/layout/AdminLayout.jsx
import { Link, NavLink, Outlet } from "react-router-dom";
import { useTranslation } from "react-i18next";
import {
  ClipboardList,
  LayoutDashboard,
  LogOut,
  Package,
  PlusCircle,
  Users,
} from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import LanguageSwitcher from "../LanguageSwitcher";

const links = [
  { to: "/admin", key: "dashboard", icon: LayoutDashboard, end: true },
  { to: "/admin/orders", key: "orders", icon: ClipboardList, end: true },
  { to: "/admin/orders/new", key: "newOrder", icon: PlusCircle, end: true },
  { to: "/admin/products", key: "products", icon: Package },
  { to: "/admin/customers", key: "customers", icon: Users },
];

export default function AdminLayout() {
  const { t } = useTranslation();
  const { user, logout } = useAuth();

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="sticky top-0 z-30 shadow-sm">
        {/* Row 1: brand and account */}
        <div className="bg-ink text-white">
          <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3">
            <Link
              to="/admin"
              className="flex items-center gap-2 text-xl font-black tracking-tighter"
            >
              <span>
                ROGUE<span className="text-accent">V</span>
              </span>
              <span className="rounded bg-white/10 px-2 py-0.5 text-xs font-medium tracking-normal text-gray-300">
                {t("admin.label")}
              </span>
            </Link>

            <div className="flex items-center gap-3 text-sm sm:gap-5">
              <LanguageSwitcher dark />
              <span className="hidden text-gray-300 lg:inline">
                {t("admin.loggedInAs")}:{" "}
                <b className="text-white">{user?.name}</b>
              </span>
              <Link
                to="/"
                className="hidden text-gray-300 hover:text-white sm:inline"
              >
                {t("admin.viewStore")}
              </Link>
              <button
                onClick={logout}
                className="flex items-center gap-1 text-gray-300 hover:text-white"
                aria-label={t("nav.logout")}
              >
                <LogOut size={16} />
                <span className="hidden sm:inline">{t("nav.logout")}</span>
              </button>
            </div>
          </div>
        </div>

        {/* Row 2: page menu (scrolls sideways on small screens) */}
        <nav className="border-b border-gray-200 bg-white">
          <div className="mx-auto flex max-w-7xl gap-6 overflow-x-auto px-4">
            {links.map(({ to, key, icon: Icon, end }) => (
              <NavLink
                key={to}
                to={to}
                end={end}
                className={({ isActive }) =>
                  `flex items-center gap-2 whitespace-nowrap border-b-2 py-3 text-sm font-semibold ${
                    isActive
                      ? "border-accent text-ink"
                      : "border-transparent text-gray-500 hover:text-ink"
                  }`
                }
              >
                <Icon size={16} />
                {t(`admin.nav.${key}`)}
              </NavLink>
            ))}
          </div>
        </nav>
      </header>

      <main className="mx-auto max-w-7xl p-4 md:p-8">
        <Outlet />
      </main>
    </div>
  );
}
