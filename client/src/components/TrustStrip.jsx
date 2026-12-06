// client/src/components/TrustStrip.jsx
import { useTranslation } from "react-i18next";
import { Banknote, Headset, RefreshCw, Truck } from "lucide-react";
import { DELIVERY } from "../lib/config";
import { money } from "../lib/format";

export default function TrustStrip() {
  const { t } = useTranslation();

  const items = [
    { icon: Banknote, title: t("trust.codTitle"), text: t("trust.codText") },
    {
      icon: Truck,
      title: t("trust.deliveryTitle"),
      text: t("trust.deliveryText", {
        inside: money(DELIVERY.inside_dhaka),
        outside: money(DELIVERY.outside_dhaka),
      }),
    },
    {
      icon: RefreshCw,
      title: t("trust.exchangeTitle"),
      text: t("trust.exchangeText"),
    },
    {
      icon: Headset,
      title: t("trust.supportTitle"),
      text: t("trust.supportText"),
    },
  ];

  return (
    <section className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
      {items.map(({ icon: Icon, title, text }) => (
        <div
          key={title}
          className="flex items-start gap-3 rounded-xl border border-gray-200 bg-white p-4"
        >
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gray-100 text-ink">
            <Icon size={20} />
          </span>
          <div>
            <p className="text-sm font-bold">{title}</p>
            <p className="text-xs text-gray-500">{text}</p>
          </div>
        </div>
      ))}
    </section>
  );
}
