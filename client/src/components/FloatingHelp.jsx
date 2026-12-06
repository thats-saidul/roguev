// client/src/components/FloatingHelp.jsx
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { ArrowUp, MessageCircle, Send } from "lucide-react";
import { SOCIAL } from "../lib/config";

// Floating chat buttons (WhatsApp, Messenger) and a back-to-top button
export default function FloatingHelp() {
  const { t } = useTranslation();
  const [showTop, setShowTop] = useState(false);

  // Subscribe to scroll events. State changes only inside the event callback.
  useEffect(() => {
    const onScroll = () => setShowTop(window.scrollY > 600);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const hasChat = Boolean(SOCIAL.whatsapp || SOCIAL.messenger);
  const roundButton =
    "flex h-12 w-12 items-center justify-center rounded-full text-white shadow-lg transition hover:scale-105";

  return (
    <div className="fixed bottom-4 right-4 z-40 flex flex-col items-end gap-3">
      {showTop && (
        <button
          type="button"
          onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
          aria-label={t("help.backToTop")}
          title={t("help.backToTop")}
          className="flex h-11 w-11 items-center justify-center rounded-full bg-white text-ink shadow-lg ring-1 ring-gray-200 hover:bg-gray-50"
        >
          <ArrowUp size={18} />
        </button>
      )}

      {hasChat && (
        <div className="flex items-center gap-2">
          <span className="hidden rounded-full bg-ink px-3 py-1.5 text-xs font-semibold text-white shadow sm:inline">
            {t("help.needHelp")}
          </span>
          {SOCIAL.whatsapp && (
            <a
              href={`https://wa.me/${SOCIAL.whatsapp}`}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={t("help.whatsapp")}
              title={t("help.whatsapp")}
              className={`${roundButton} bg-[#25D366]`}
            >
              <MessageCircle size={22} />
            </a>
          )}
          {SOCIAL.messenger && (
            <a
              href={`https://m.me/${SOCIAL.messenger}`}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={t("help.messenger")}
              title={t("help.messenger")}
              className={`${roundButton} bg-[#0084FF]`}
            >
              <Send size={20} />
            </a>
          )}
        </div>
      )}
    </div>
  );
}
