import i18n, {
    getSystemLanguage,
    isSupportedLanguage,
    LanguagePreference,
    SupportedLanguage,
} from "@/i18n";
import { useSettings } from "@/hooks/useSettings";
import { createContext, ReactNode, useContext, useEffect, useState } from "react";
import { AppState } from "react-native";

export type DateLocale = "en-US" | "hi-IN" | "bn-IN" | "ta-IN" | "es-ES" | "fr-FR" | "de-DE" | "nl-NL" | "pt-BR";

const DATE_LOCALES: Record<SupportedLanguage, DateLocale> = {
    en: "en-US",
    hi: "hi-IN",
    bn: "bn-IN",
    ta: "ta-IN",
    es: "es-ES",
    fr: "fr-FR",
    de: "de-DE",
    nl: "nl-NL",
    "pt-BR": "pt-BR",
};

interface LanguageContextType {
    languageMode: LanguagePreference;
    activeLanguage: SupportedLanguage;
    dateLocale: DateLocale;
    setLanguageMode: (mode: LanguagePreference) => void;
    reloadLanguage: () => Promise<void>;
}

const LanguageContext = createContext<LanguageContextType | null>(null);

export function LanguageProvider({ children }: { children: ReactNode }) {
    const { getSetting, setSetting } = useSettings();
    const [languageMode, setLanguageModeState] = useState<LanguagePreference>("system");
    const [systemLanguage, setSystemLanguage] = useState<SupportedLanguage>(() =>
        getSystemLanguage()
    );

    useEffect(() => {
        getSetting("app_language").then((val) => {
            if (val === "system" || isSupportedLanguage(val)) {
                setLanguageModeState(val);
            }
        });
    }, [getSetting]);


    useEffect(() => {
        const sub = AppState.addEventListener("change", (state) => {
            if (state === "active") {
                setSystemLanguage(getSystemLanguage());
            }
        });
        return () => sub.remove();
    }, []);

    const activeLanguage: SupportedLanguage = languageMode === "system" ? systemLanguage : languageMode;

    const dateLocale: DateLocale = DATE_LOCALES[activeLanguage] ?? "en-US";

    useEffect(() => {
        if (i18n.language !== activeLanguage) {
            i18n.changeLanguage(activeLanguage);
        }
    }, [activeLanguage]);

    const setLanguageMode = (mode: LanguagePreference) => {
        setLanguageModeState(mode);
        setSetting("app_language", mode);
    };

    const reloadLanguage = async () => {
        const val = await getSetting("app_language");
        if (val === "system" || isSupportedLanguage(val)) {
            setLanguageModeState(val);
        } else {
            setLanguageModeState("system");
        }
    };


    return (
        <LanguageContext.Provider
            value={{
                languageMode,
                activeLanguage,
                dateLocale,
                setLanguageMode,
                reloadLanguage,
            }}
        >
            {children}
        </LanguageContext.Provider>
    );
}

export function useLanguage() {
    const context = useContext(LanguageContext);
    if (!context) {
        throw new Error("useLanguage must be used within a LanguageProvider");
    }
    return context;
}