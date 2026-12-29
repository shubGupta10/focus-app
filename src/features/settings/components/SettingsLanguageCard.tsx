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
        <View className="px-6 mb-5">
            <Text className="text-accent font-bold text-[13px] mb-2.5 ml-2">
                {t("settings.language.section")}
            </Text>

            <AnimatedPressable
                onPress={() => setShowModal(true)}
                hapticMode="light"
                scaleTo={0.98}
                className="bg-surfaceElevated rounded-3xl px-5 py-4 flex-row items-center justify-between"
                accessibilityRole="button"
                accessibilityLabel={`${t("settings.language.title")}: ${currentLabel}`}
            >
                <View className="flex-row items-center flex-1 pr-3">
                    <View className="w-7 items-center justify-center mr-4">
                        <Ionicons name="language-outline" size={22} color={colors.textSecondary} />
                    </View>
                    <View className="flex-1">
                        <Text className="text-text font-bold text-[16px] mb-0.5">
                            {t("settings.language.title")}
                        </Text>
                        <Text className="text-textSecondary text-sm leading-5">
                            {t("settings.language.description")}
                        </Text>
                    </View>
                </View>

                <View className="flex-row items-center bg-surface px-3.5 py-2 rounded-full">
                    <Text className="text-text font-semibold text-sm mr-1">
                        {currentLabel}
                    </Text>
                    <Ionicons name="chevron-forward" size={16} color={colors.textSecondary} />
                </View>
            </AnimatedPressable>


            <LanguagePickerModal
                visible={showModal}
                onClose={() => setShowModal(false)}
                selectedLanguage={languageMode}
                onSelect={setLanguageMode}
            />
        </View>
    )
}