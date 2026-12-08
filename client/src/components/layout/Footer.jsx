// client/src/components/layout/Footer.jsx
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { Mail, MapPin, Phone } from "lucide-react";
import { FaFacebookF, FaInstagram } from "react-icons/fa";
import { SOCIAL, STORE } from "../../lib/config";
import { useTrustItems } from "../trustItems";

function Column({ title, children }) {
  return (
    <div>
      <h3 className="mb-4 text-sm font-bold uppercase tracking-wider text-white">
        {title}
      </h3>
      <ul className="space-y-2.5 text-sm">{children}</ul>
    </div>
  );
}

const linkClass = "hover:text-white";

export default function Footer({ categories = [] }) {
  const { t } = useTranslation();
  const trust = useTrustItems();
  const socials = [
    { label: "Facebook", url: SOCIAL.facebook, icon: FaFacebookF },
    { label: "Instagram", url: SOCIAL.instagram, icon: FaInstagram },
  ].filter((s) => s.url);

  return (
    <footer className="bg-ink text-gray-300">
      {/* 1 column on mobile, 3 on tablet, 4 on laptop */}
      <div className="mx-auto grid max-w-7xl gap-10 px-6 py-10 md:grid-cols-3 lg:grid-cols-4 lg:py-14">
        <Column title={t("footer.contactInfo")}>
          {STORE.address && (
            <li className="flex items-start gap-2">
              <MapPin size={15} className="mt-0.5 shrink-0" /> {STORE.address}
            </li>
          )}
          {STORE.phone && (
            <li>
              <a
                href={`tel:${STORE.phone}`}
                className={`flex items-center gap-2 ${linkClass}`}
              >
                <Phone size={15} /> {STORE.phone}
              </a>
            </li>
          )}
          {STORE.email && (
            <li>
              <a
                href={`mailto:${STORE.email}`}
                className={`flex items-center gap-2 ${linkClass}`}
              >
                <Mail size={15} /> {STORE.email}
              </a>
            </li>
          )}
          {socials.length > 0 && (
            <li className="flex gap-4 pt-2">
              {socials.map(({ label, url, icon: Icon }) => (
                <a
                  key={label}
                  href={url}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={label}
                  className={linkClass}
                >
                  <Icon size={18} />
                </a>
              ))}
            </li>
          )}
        </Column>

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

        <Column title={t("footer.aboutTitle")}>
          <li className="leading-relaxed">{t("footer.about")}</li>
          {trust.map(({ id, icon: Icon, title }) => (
            <li key={id} className="flex items-center gap-2">
              <Icon size={15} className="shrink-0 text-accent" /> {title}
            </li>
          ))}
        </Column>
      </div>

      <div className="border-t border-white/10">
        <div className="mx-auto flex max-w-7xl flex-col gap-2 px-6 py-5 text-xs sm:flex-row sm:justify-between">
          <p>
            &copy; {new Date().getFullYear()} RogueV. {t("footer.rights")}
          </p>
          <p>{t("footer.cod")}</p>
        </div>
      </div>
    </footer>
  );
}
