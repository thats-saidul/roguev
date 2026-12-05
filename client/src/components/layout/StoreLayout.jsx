// client/src/components/layout/StoreLayout.jsx
import { useState } from "react";
import {
  Link,
  Outlet,
  useLocation,
  useNavigate,
  useSearchParams,
} from "react-router-dom";
import { useTranslation } from "react-i18next";
import { Menu, Phone, Search, ShoppingBag, User, X } from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { useCart } from "../../context/CartContext";
import { useFetch } from "../../lib/useFetch";
import { num } from "../../lib/format";
import LanguageSwitcher from "../LanguageSwitcher";

const STORE_PHONE = import.meta.env.VITE_STORE_PHONE || "";

function Logo() {
  return (
    <Link to="/" className="text-3xl font-black tracking-tighter">
      ROGUE<span className="text-accent">V</span>
    </Link>
  );
}

// Search box with a category dropdown. Sends the user to /?search=...&category=...
function SearchBar({ categories, className = "" }) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const [query, setQuery] = useState(params.get("search") || "");
  const [category, setCategory] = useState(params.get("category") || "");

  const submit = (e) => {
    e.preventDefault();
    const next = new URLSearchParams();
    if (query.trim()) next.set("search", query.trim());
    if (category) next.set("category", category);
    navigate(`/?${next}`);
  };

  return (
    <form
      onSubmit={submit}
      className={`flex h-11 items-center rounded-full bg-gray-100 ${className}`}
    >
      <input
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder={t("header.searchPlaceholder")}
        className="h-full min-w-0 flex-1 bg-transparent px-5 text-sm outline-none"
      />
      <select
        value={category}
        onChange={(e) => setCategory(e.target.value)}
        className="hidden h-full max-w-40 border-l border-gray-200 bg-transparent px-3 text-sm outline-none sm:block"
      >
        <option value="">{t("header.allCategories")}</option>
        {categories.map((c) => (
          <option key={c} value={c}>
            {c}
          </option>
        ))}
      </select>
      <button
        type="submit"
        aria-label={t("common.search")}
        className="flex h-full w-12 shrink-0 items-center justify-center rounded-r-full hover:bg-gray-200"
      >
        <Search size={18} />
      </button>
    </form>
  );
}

export default function StoreLayout() {
  const { t } = useTranslation();
  const { user, isAdmin, logout } = useAuth();
  const { count } = useCart();
  const location = useLocation();
  const [params] = useSearchParams();
  const [menuOpen, setMenuOpen] = useState(false);

  const { data } = useFetch("/products/categories");
  const categories = data?.categories || [];

  const accountLink = !user ? "/login" : isAdmin ? "/admin" : "/my-orders";
  const activeCategory =
    location.pathname === "/" ? params.get("category") || "" : null;
  const categoryHref = (c) => (c ? `/?category=${encodeURIComponent(c)}` : "/");
  const closeMenu = () => setMenuOpen(false);

  return (
    <div className="flex min-h-screen flex-col">
      {/* 1. Announcement bar */}
      <div className="bg-ink px-4 py-2 text-center text-xs font-medium tracking-wide text-white sm:text-sm">
        {t("header.announcement")}
      </div>

      {/* 2. Small utility links (desktop only) */}
      <div className="hidden border-b border-gray-100 bg-white md:block">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-2 text-sm text-gray-600">
          <p>{t("header.tagline")}</p>
          <div className="flex items-center gap-5">
            {user?.role === "customer" && (
              <Link to="/my-orders" className="hover:text-ink">
                {t("nav.myOrders")}
              </Link>
            )}
            {isAdmin && (
              <Link to="/admin" className="hover:text-ink">
                {t("nav.admin")}
              </Link>
            )}
            {user ? (
              <button onClick={logout} className="hover:text-ink">
                {t("nav.logout")}
              </button>
            ) : (
              <Link to="/login" className="hover:text-ink">
                {t("nav.login")}
              </Link>
            )}
            <Link to="/cart" className="hover:text-ink">
              {t("nav.cart")}
            </Link>
            <LanguageSwitcher />
          </div>
        </div>
      </div>

      {/* 3 + 4. Main header and category menu (sticky) */}
      <header className="sticky top-0 z-30 bg-white shadow-sm">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-x-6 gap-y-3 px-4 py-4">
          <button
            type="button"
            onClick={() => setMenuOpen(!menuOpen)}
            aria-label={menuOpen ? t("header.closeMenu") : t("header.openMenu")}
            className="md:hidden"
          >
            {menuOpen ? <X size={24} /> : <Menu size={24} />}
          </button>

          <Logo />

          {/* Full width on mobile (second row), inline on desktop */}
          <SearchBar
            key={location.search}
            categories={categories}
            className="order-last w-full md:order-0 md:w-auto md:max-w-xl md:flex-1"
          />

          {STORE_PHONE && (
            <a
              href={`tel:${STORE_PHONE}`}
              className="hidden items-center gap-2 lg:flex"
            >
              <Phone size={22} />
              <span className="leading-tight">
                <span className="block text-xs text-gray-500">
                  {t("header.callUs")}
                </span>
                <span className="font-semibold">{STORE_PHONE}</span>
              </span>
            </a>
          )}

          <div className="ml-auto flex items-center gap-5">
            <Link
              to={accountLink}
              aria-label={t("header.account")}
              className="hover:text-accent"
            >
              <User size={22} />
            </Link>
            <Link
              to="/cart"
              aria-label={t("nav.cart")}
              className="relative hover:text-accent"
            >
              <ShoppingBag size={22} />
              {count > 0 && (
                <span className="absolute -right-2 -top-2 flex h-5 min-w-5 items-center justify-center rounded-full bg-accent px-1 text-[11px] font-bold text-white">
                  {num(count)}
                </span>
              )}
            </Link>
          </div>
        </div>

        {/* Category menu (desktop) */}
        <nav className="hidden border-t border-gray-100 md:block">
          <div className="mx-auto flex max-w-7xl justify-center gap-8 overflow-x-auto px-4">
            {["", ...categories].map((c) => (
              <Link
                key={c || "all"}
                to={categoryHref(c)}
                className={`whitespace-nowrap border-b-2 py-3 text-sm font-semibold uppercase tracking-wide ${
                  activeCategory === c
                    ? "border-accent text-ink"
                    : "border-transparent text-gray-600 hover:text-ink"
                }`}
              >
                {c || t("nav.all")}
              </Link>
            ))}
          </div>
        </nav>

        {/* Mobile menu panel */}
        {menuOpen && (
          <div className="border-t border-gray-100 md:hidden">
            <div className="space-y-4 px-4 py-4">
              <div className="space-y-1" onClick={closeMenu}>
                {["", ...categories].map((c) => (
                  <Link
                    key={c || "all"}
                    to={categoryHref(c)}
                    className={`block rounded-lg px-3 py-2 text-sm font-semibold uppercase ${
                      activeCategory === c
                        ? "bg-gray-100 text-ink"
                        : "text-gray-600"
                    }`}
                  >
                    {c || t("nav.all")}
                  </Link>
                ))}
              </div>

              <div
                className="space-y-1 border-t border-gray-100 pt-3 text-sm"
                onClick={closeMenu}
              >
                {user?.role === "customer" && (
                  <Link to="/my-orders" className="block px-3 py-2">
                    {t("nav.myOrders")}
                  </Link>
                )}
                {isAdmin && (
                  <Link to="/admin" className="block px-3 py-2">
                    {t("nav.admin")}
                  </Link>
                )}
                {user ? (
                  <button onClick={logout} className="block px-3 py-2">
                    {t("nav.logout")}
                  </button>
                ) : (
                  <Link to="/login" className="block px-3 py-2">
                    {t("nav.login")}
                  </Link>
                )}
                {STORE_PHONE && (
                  <a
                    href={`tel:${STORE_PHONE}`}
                    className="flex items-center gap-2 px-3 py-2"
                  >
                    <Phone size={16} /> {STORE_PHONE}
                  </a>
                )}
              </div>

              <div className="px-3">
                <LanguageSwitcher />
              </div>
            </div>
          </div>
        )}
      </header>

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-8">
        <Outlet />
      </main>

      <footer className="bg-ink text-gray-400">
        <div className="mx-auto flex max-w-7xl flex-col gap-2 px-4 py-8 text-sm sm:flex-row sm:items-center sm:justify-between">
          <p className="text-xl font-black tracking-tighter text-white">
            ROGUE<span className="text-accent">V</span>
          </p>
          <p>{t("footer.cod")}</p>
          <p>
            &copy; {new Date().getFullYear()} RogueV. {t("footer.rights")}
          </p>
        </div>
      </footer>
    </div>
  );
}
