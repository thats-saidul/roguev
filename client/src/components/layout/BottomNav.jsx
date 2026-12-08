// client/src/components/layout/BottomNav.jsx
import { NavLink } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { Home, LayoutGrid, ShoppingBag, User } from "lucide-react";
import { useCart } from "../../context/CartContext";
import { num } from "../../lib/format";

// App-style bar fixed at the bottom of the screen (mobile + tablet only)
export default function BottomNav({ accountLink }) {
  const { t } = useTranslation();
  const { count } = useCart();

  const items = [
    { to: "/", label: t("nav.home"), icon: Home, end: true },
    { to: "/shop", label: t("nav.shop"), icon: LayoutGrid },
    { to: "/cart", label: t("nav.cart"), icon: ShoppingBag, badge: count },
    { to: accountLink, label: t("header.account"), icon: User },
  ];

  return (
    <nav
      aria-label={t("header.account")}
      className="fixed inset-x-0 bottom-0 z-40 border-t border-gray-200 bg-white pb-[env(safe-area-inset-bottom)] lg:hidden"
    >
      <div className="grid h-14 grid-cols-4">
        {items.map(({ to, label, icon: Icon, end, badge }) => (
          <NavLink
            key={label}
            to={to}
            end={end}
            aria-label={label}
            title={label}
            className={({ isActive }) =>
              `flex items-center justify-center ${isActive ? "text-accent" : "text-gray-700"}`
            }
          >
            <span className="relative">
              <Icon size={22} />
              {badge > 0 && (
                <span className="absolute -right-3 -top-2 flex h-4 min-w-4 items-center justify-center rounded-full bg-accent px-1 text-[10px] font-bold text-white">
                  {num(badge)}
                </span>
              )}
            </span>
          </NavLink>
        ))}
      </div>
    </nav>
  );
}
