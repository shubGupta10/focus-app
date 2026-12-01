import { useState } from "react";
import { Text, View } from "react-native";
import Ionicons from "@expo/vector-icons/Ionicons";
import { useTranslation } from "react-i18next";
import { useLanguage } from "@/contexts/LanguageContext";
import type { SupportedLanguage } from "@/i18n"
import { LanguagePickerModal } from "./modals/LanguagePickerModal";
import { useTheme } from "@/contexts/ThemeContext";
import { AnimatedPressable } from "@/components/AnimatedPressable";

const LANGUAGE_DISPLAY: Record<SupportedLanguage, string> = {
    en: "English",
    hi: "हिन्दी",
    bn: "বাংলা",
    ta: "தமிழ்",
    es: "Español",
    fr: "Français",
    de: "Deutsch",
    nl: "Nederlands",
    "pt-BR": "Português (Brasil)",
};

export function SettingsLanguageCard() {
    const { t } = useTranslation();
    const { colors } = useTheme();
    const { languageMode, activeLanguage, setLanguageMode } = useLanguage();
    const [showModal, setShowModal] = useState(false);


    const currentLabel = LANGUAGE_DISPLAY[activeLanguage];

    return (
        <View className="px-6 mb-6">
            <Text className="text-accent font-bold text-sm tracking-widest uppercase mb-3 ml-2">
                {t("settings.language.section")}
            </Text>

            <View className="bg-surfaceElevated border border-border rounded-3xl p-5"
                style={{
                    elevation: 2,
                    shadowColor: "#000",
                    shadowOffset: { width: 0, height: 4 },
                    shadowOpacity: 0.06,
                    shadowRadius: 10,
                }}
            >
                <AnimatedPressable
                    onPress={() => setShowModal(true)}
                    hapticMode="light"
                    scaleTo={0.98}
                    className="flex-row items-center justify-between"
                    accessibilityRole="button"
                    accessibilityLabel={`${t("settings.language.title")}: ${currentLabel}`}
                >
                    <View className="flex-1 pr-4">
                        <Text className="text-text font-bold text-[16px] mb-1">
                            {t("settings.language.title")}
                        </Text>

                        <Text className="text-textSecondary text-sm leading-5">
                            {t("settings.language.description")}
                        </Text>
                    </View>

                    <View className="flex-row items-center bg-surface border border-border px-3.5 py-2 rounded-2xl">
                        <Text className="text-text font-bold text-sm mr-1.5">
                            {currentLabel}
                        </Text>

                        <Ionicons name="chevron-forward" size={16} color={colors.textSecondary} />
                    </View>
                </AnimatedPressable>
            </View>


            <LanguagePickerModal
                visible={showModal}
                onClose={() => setShowModal(false)}
                selectedLanguage={languageMode}
                onSelect={setLanguageMode}
            />
        </View>
    )
}