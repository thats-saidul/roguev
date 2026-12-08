// client/src/components/trustItems.js
import { useTranslation } from "react-i18next";
import { Banknote, Headset, RefreshCw, Truck } from "lucide-react";
import { DELIVERY } from "../lib/config";
import { money } from "../lib/format";

// The four trust messages, shared by the header ticker and the home page strip
export function useTrustItems() {
  const { t } = useTranslation();
  return [
    {
      id: "cod",
      icon: Banknote,
      title: t("trust.codTitle"),
      text: t("trust.codText"),
    },
    {
      id: "delivery",
      icon: Truck,
      title: t("trust.deliveryTitle"),
      text: t("trust.deliveryText", {
        inside: money(DELIVERY.inside_dhaka),
        outside: money(DELIVERY.outside_dhaka),
      }),
    },
    {
      id: "exchange",
      icon: RefreshCw,
      title: t("trust.exchangeTitle"),
      text: t("trust.exchangeText"),
    },
    {
      id: "support",
      icon: Headset,
      title: t("trust.supportTitle"),
      text: t("trust.supportText"),
    },
  ];
}
