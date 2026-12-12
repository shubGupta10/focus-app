import { getLocales } from "expo-localization";
import i18n, { use as registerI18nPlugin } from "i18next";
import { initReactI18next } from "react-i18next";

import en from "./locales/en.json";
import hi from "./locales/hi.json";
import bn from "./locales/bn.json";
import ta from "./locales/ta.json";
import es from "./locales/es.json";
import fr from "./locales/fr.json";
import de from "./locales/de.json";
import nl from "./locales/nl.json";
import ptBR from "./locales/pt-BR.json";

export type SupportedLanguage = "en" | "hi" | "bn" | "ta" | "es" | "fr" | "de" | "nl" | "pt-BR";
export type LanguagePreference = "system" | SupportedLanguage;

export const SUPPORTED_LANGUAGES: readonly SupportedLanguage[] = [
    "en",
    "hi",
    "bn",
    "ta",
    "es",
    "fr",
    "de",
    "nl",
    "pt-BR",
];

const resources = {
    en: { translation: en },
    hi: { translation: hi },
    bn: { translation: bn },
    ta: { translation: ta },
    es: { translation: es },
    fr: { translation: fr },
    de: { translation: de },
    nl: { translation: nl },
    "pt-BR": { translation: ptBR },
};

export function isSupportedLanguage(val: string | null): val is SupportedLanguage {
    return val !== null && (SUPPORTED_LANGUAGES as readonly string[]).includes(val);
}

export function getSystemLanguage(): SupportedLanguage {
    try {
        const deviceLanguage = getLocales()[0];
        switch (deviceLanguage?.languageCode) {
            case "pt":
                return "pt-BR";
            case "hi":
                return "hi";
            case "bn":
                return "bn";
            case "ta":
                return "ta";
            case "es":
                return "es";
            case "fr":
                return "fr";
            case "de":
                return "de";
            case "nl":
                return "nl";
            default:
                return "en";
        }
    } catch {
        return "en";
    }
}

if (!i18n.isInitialized) {
    registerI18nPlugin(initReactI18next).init({
        resources,
        lng: getSystemLanguage(),
        fallbackLng: "en",
        interpolation: {
            escapeValue: false,
        },
    });
} else {
    Object.entries(resources).forEach(([lng, bundle]) => {
        i18n.addResourceBundle(lng, "translation", bundle.translation, true, true);
    });
}

export default i18n;