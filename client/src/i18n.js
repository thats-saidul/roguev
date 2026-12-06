// client/src/i18n.js
import i18n from "i18next";
import { initReactI18next } from "react-i18next";
import en from "./locales/en.json";
import bn from "./locales/bn.json";
import adminEn from "./locales/admin-en.json";
import adminBn from "./locales/admin-bn.json";

const LANG_KEY = "roguev_lang";

function savedLanguage() {
  try {
    return localStorage.getItem(LANG_KEY) === "bn" ? "bn" : "en";
  } catch {
    return "en";
  }
}

i18n.use(initReactI18next).init({
  resources: {
    en: { translation: { ...en, ...adminEn } },
    bn: { translation: { ...bn, ...adminBn } },
  },
  lng: savedLanguage(), // first visit: English
  fallbackLng: "en", // if a Bangla key is missing, show English
  interpolation: { escapeValue: false }, // React already escapes output
});

// Remember the choice and update <html lang="..."> for accessibility
document.documentElement.lang = i18n.language;
i18n.on("languageChanged", (lng) => {
  try {
    localStorage.setItem(LANG_KEY, lng);
  } catch {
    /* storage not available */
  }
  document.documentElement.lang = lng;
});

export default i18n;
