// client/src/components/layout/Footer.jsx
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { Mail, MapPin, Phone } from "lucide-react";
import { SOCIAL, STORE } from "../../lib/config";

function Column({ title, children }) {
  return (
    <div>
      <h3 className="mb-4 text-sm font-bold uppercase tracking-wider text-white">
        {title}
      </h3>
      <ul className="space-y-2 text-sm">{children}</ul>
    </div>
  );
}

const linkClass = "hover:text-white";

export default function Footer({ categories = [] }) {
  const { t } = useTranslation();
  const socials = [
    { label: "Facebook", url: SOCIAL.facebook },
    { label: "Instagram", url: SOCIAL.instagram },
  ].filter((s) => s.url);

  return (
    <footer className="bg-ink text-gray-400">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-12 sm:grid-cols-2 lg:grid-cols-4">
        {/* Brand */}
        <div className="space-y-4">
          <p className="text-2xl font-black tracking-tighter text-white">
            ROGUE<span className="text-accent">V</span>
          </p>
          <p className="text-sm leading-relaxed">{t("footer.about")}</p>
          {socials.length > 0 && (
            <div className="space-y-2">
              <p className="text-xs font-semibold uppercase tracking-wider text-white">
                {t("footer.follow")}
              </p>
              <div className="flex gap-4 text-sm">
                {socials.map((s) => (
                  <a
                    key={s.label}
                    href={s.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={linkClass}
                  >
                    {s.label}
                  </a>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Shop */}
        <Column title={t("footer.shop")}>
          <li>
            <Link to="/shop" className={linkClass}>
              {t("nav.all")}
            </Link>
          </li>
          {categories.map((c) => (
            <li key={c}>
              <Link
                to={`/shop?category=${encodeURIComponent(c)}`}
                className={linkClass}
              >
                {c}
              </Link>
            </li>
          ))}
        </Column>

        {/* Help */}
        <Column title={t("footer.help")}>
          <li>
            <Link to="/my-orders" className={linkClass}>
              {t("nav.myOrders")}
            </Link>
          </li>
          <li>
            <Link to="/cart" className={linkClass}>
              {t("nav.cart")}
            </Link>
          </li>
          <li>
            <Link to="/login" className={linkClass}>
              {t("nav.login")}
            </Link>
          </li>
          <li>
            <Link to="/register" className={linkClass}>
              {t("auth.createAccount")}
            </Link>
          </li>
        </Column>

        {/* Contact */}
        <Column title={t("footer.contact")}>
          {STORE.phone && (
            <li>
              <a
                href={`tel:${STORE.phone}`}
                className={`flex items-center gap-2 ${linkClass}`}
              >
                <Phone size={14} /> {STORE.phone}
              </a>
            </li>
          )}
          {STORE.email && (
            <li>
              <a
                href={`mailto:${STORE.email}`}
                className={`flex items-center gap-2 ${linkClass}`}
              >
                <Mail size={14} /> {STORE.email}
              </a>
            </li>
          )}
          {STORE.address && (
            <li className="flex items-start gap-2">
              <MapPin size={14} className="mt-0.5 shrink-0" /> {STORE.address}
            </li>
          )}
        </Column>
      </div>

      <div className="border-t border-white/10">
        <div className="mx-auto flex max-w-7xl flex-col gap-2 px-4 py-5 text-xs sm:flex-row sm:justify-between">
          <p>
            &copy; {new Date().getFullYear()} RogueV. {t("footer.rights")}
          </p>
          <p>{t("footer.cod")}</p>
        </div>
      </div>
    </footer>
  );
}
