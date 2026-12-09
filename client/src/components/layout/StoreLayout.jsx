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
import { STORE } from "../../lib/config";
import LanguageSwitcher from "../LanguageSwitcher";
import FloatingHelp from "../FloatingHelp";
import TrustTicker from "../TrustTicker";
import Footer from "./Footer";
import BottomNav from "./BottomNav";

const categoryHref = (c) =>
  c ? `/shop?category=${encodeURIComponent(c)}` : "/shop";

function Logo() {
  return (
    <Link to="/" className="text-2xl font-black tracking-tighter lg:text-3xl">
      ROGUE<span className="text-accent">V</span>
    </Link>
  );
}

// Search box with a category dropdown. Sends the user to /shop?search=...&category=...
function SearchBar({ categories, className = "", autoFocus = false, onDone }) {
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
    navigate(`/shop?${next}`);
    onDone?.();
  };

  return (
    <form
      onSubmit={submit}
      className={`flex h-11 items-center rounded-full bg-gray-100 ${className}`}
    >
      <input
        value={query}
        autoFocus={autoFocus}
        onChange={(e) => setQuery(e.target.value)}
        placeholder={t("header.searchPlaceholder")}
        className="h-full min-w-0 flex-1 bg-transparent px-5 text-base outline-none lg:text-sm"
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
  const { user, isPanelUser, logout } = useAuth();
  const { count } = useCart();
  const location = useLocation();
  const [params] = useSearchParams();
  const [menuOpen, setMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);

  const { data } = useFetch("/products/categories");
  const categories = data?.categories || [];

  // Guest -> login, employee/admin -> panel, customer -> My account
  const accountLink = !user ? "/login" : isPanelUser ? "/admin" : "/account";
  const activeCategory =
    location.pathname === "/shop" ? params.get("category") || "" : null;
  const isHome = location.pathname === "/";
  // Login / registration pages: full width, no footer (Sailor style)
  const isAuthPage = ["/login", "/register"].includes(location.pathname);

  const toggleMenu = () => {
    setMenuOpen(!menuOpen);
    setSearchOpen(false);
  };
  const toggleSearch = () => {
    setSearchOpen(!searchOpen);
    setMenuOpen(false);
  };
  const closeMenu = () => setMenuOpen(false);

  return (
    // Bottom padding leaves room for the fixed bottom bar on mobile and tablet
    <div className="flex min-h-screen flex-col pb-[calc(3.5rem+env(safe-area-inset-bottom))] lg:pb-0">
      {/* 1. Announcement bar */}
      <div className="bg-ink px-4 py-2 text-center text-xs font-medium tracking-wide text-white sm:text-sm">
        {t("header.announcement")}
      </div>

      {/* 2. Trust ticker + small links (laptop only) */}
      <div className="hidden border-b border-gray-100 bg-white lg:block">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-6 px-4 py-2 text-sm text-gray-600">
          <TrustTicker />
          <div className="flex shrink-0 items-center gap-5">
            {user?.role === "customer" && (
              <Link to="/my-orders" className="hover:text-ink">
                {t("nav.myOrders")}
              </Link>
            )}
            {user?.role === "customer" && (
              <Link to="/account" className="hover:text-ink">
                {t("nav.account")}
              </Link>
            )}
            {isPanelUser && (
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

      <header className="sticky top-0 z-30 bg-white shadow-sm">
        {/* Mobile + tablet header: menu | logo | search */}
        <div className="grid grid-cols-[2.5rem_1fr_2.5rem] items-center px-3 py-3 lg:hidden">
          <button
            type="button"
            onClick={toggleMenu}
            aria-label={menuOpen ? t("header.closeMenu") : t("header.openMenu")}
            className="flex h-10 w-10 items-center justify-center"
          >
            {menuOpen ? <X size={24} /> : <Menu size={24} />}
          </button>
          <div className="text-center">
            <Logo />
          </div>
          <button
            type="button"
            onClick={toggleSearch}
            aria-label={t("common.search")}
            className="flex h-10 w-10 items-center justify-center"
          >
            {searchOpen ? <X size={22} /> : <Search size={22} />}
          </button>
        </div>

        {searchOpen && (
          <div className="border-t border-gray-100 px-3 py-3 lg:hidden">
            <SearchBar
              key={location.search}
              categories={categories}
              className="w-full"
              autoFocus
              onDone={() => setSearchOpen(false)}
            />
          </div>
        )}

        {/* Laptop header */}
        <div className="mx-auto hidden max-w-7xl items-center gap-8 px-4 py-4 lg:flex">
          <Logo />
          <SearchBar
            key={location.search}
            categories={categories}
            className="max-w-xl flex-1"
          />
          {STORE.phone && (
            <a href={`tel:${STORE.phone}`} className="flex items-center gap-2">
              <Phone size={22} />
              <span className="leading-tight">
                <span className="block text-xs text-gray-500">
                  {t("header.callUs")}
                </span>
                <span className="font-semibold">{STORE.phone}</span>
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

        {/* Category menu (laptop) */}
        <nav className="hidden border-t border-gray-100 lg:block">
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

        {/* Menu panel (mobile + tablet) */}
        {menuOpen && (
          <div className="max-h-[70vh] overflow-y-auto border-t border-gray-100 lg:hidden">
            <div className="space-y-4 px-4 py-4">
              <div className="space-y-1" onClick={closeMenu}>
                {["", ...categories].map((c) => (
                  <Link
                    key={c || "all"}
                    to={categoryHref(c)}
                    className={`block rounded-lg px-3 py-2 text-sm font-semibold uppercase ${
                      activeCategory === c
                        ? "bg-gray-100 text-ink"
                        : "text-gray-700"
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
                {user?.role === "customer" && (
                  <Link to="/account" className="block px-3 py-2">
                    {t("nav.account")}
                  </Link>
                )}
                {isPanelUser && (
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
                {STORE.phone && (
                  <a
                    href={`tel:${STORE.phone}`}
                    className="flex items-center gap-2 px-3 py-2"
                  >
                    <Phone size={16} /> {STORE.phone}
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

      <main
        className={
          isHome || isAuthPage
            ? "w-full flex-1"
            : "mx-auto w-full max-w-7xl flex-1 px-4 py-8"
        }
      >
        <Outlet />
      </main>

      {!isAuthPage && <Footer categories={categories} />}
      <FloatingHelp />
      <BottomNav accountLink={accountLink} />
    </div>
  );
}
