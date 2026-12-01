import React from "react";
import { Modal, Pressable, ScrollView, Text, TouchableOpacity, View, useWindowDimensions } from "react-native";
import { BlurView } from "expo-blur";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { useTranslation } from "react-i18next";
import {
    getSystemLanguage,
    type LanguagePreference,
    type SupportedLanguage,
} from "@/i18n";
import { useTheme } from "@/contexts/ThemeContext";
import { AnimatedPressable } from "@/components/AnimatedPressable";

interface LanguageOption {
    code: SupportedLanguage;
    nativeName: string;
    englishName: string;
}

const LANGUAGE_OPTIONS: LanguageOption[] = [
    { code: "en", nativeName: "English", englishName: "English" },
    { code: "hi", nativeName: "हिन्दी", englishName: "Hindi" },
    { code: "bn", nativeName: "বাংলা", englishName: "Bengali" },
    { code: "ta", nativeName: "தமிழ்", englishName: "Tamil" },
    { code: "es", nativeName: "Español", englishName: "Spanish" },
    { code: "fr", nativeName: "Français", englishName: "French" },
    { code: "de", nativeName: "Deutsch", englishName: "German" },
    { code: "nl", nativeName: "Nederlands", englishName: "Dutch" },
    { code: "pt-BR", nativeName: "Português (Brasil)", englishName: "Portuguese (Brazil)" },
];

interface LanguagePickerModalProps {
    visible: boolean;
    onClose: () => void;
    selectedLanguage: LanguagePreference;
    onSelect: (mode: LanguagePreference) => void;
}

export function LanguagePickerModal({
    visible,
    onClose,
    selectedLanguage,
    onSelect
}: LanguagePickerModalProps) {
    const { t } = useTranslation();
    const { colors, isDarkMode } = useTheme();
    const insets = useSafeAreaInsets();
    const { height } = useWindowDimensions();
    const router = useRouter();
    const listMaxHeight = Math.min(Math.round(height * 0.56), 440);

    const phoneLanguage = getSystemLanguage();
    const phoneLanguageLabel = LANGUAGE_OPTIONS.find((item) => item.code === phoneLanguage)?.nativeName ?? "English";

    const handleSelect = (mode: LanguagePreference) => {
        onSelect(mode);
        onClose();
    };

    const handleRequestLanguage = () => {
        onClose();
        router.push("/feedback");
    };

    return (
        <Modal
            visible={visible}
            transparent
            animationType="slide"
            statusBarTranslucent
            onRequestClose={onClose}
        >
            <View className="flex-1 justify-end">
                <BlurView
                    intensity={25}
                    tint={isDarkMode ? "dark" : "light"}
                    className="absolute inset-0"
                >
                    <Pressable className="flex-1 bg-black/40" onPress={onClose} />
                </BlurView>

                <View
                    className="bg-surfaceElevated rounded-t-[32px] border-t border-border px-6 pt-3"
                    style={{ paddingBottom: Math.max(insets.bottom + 16, 24) }}
                >
                    <View className="w-10 h-1 rounded-full bg-border self-center mb-5" />

                    <View className="flex-row items-start justify-between mb-5">
                        <View className="flex-1 pr-4">
                            <Text className="text-text font-bold text-xl mb-1">
                                {t("settings.language.title")}
                            </Text>
                            <Text className="text-textSecondary text-sm">
                                {t("settings.language.modalSubtitle")}
                            </Text>
                        </View>

                        <TouchableOpacity
                            onPress={onClose}
                            activeOpacity={0.7}
                            className="w-9 h-9 rounded-full bg-surface border border-border items-center justify-center"
                        >
                            <Ionicons name="close" size={18} color={colors.textSecondary} />
                        </TouchableOpacity>
                    </View>

                    <ScrollView
                        showsVerticalScrollIndicator={false}
                        style={{ maxHeight: listMaxHeight }}
                    >
                        <AnimatedPressable
                            onPress={() => handleSelect("system")}
                            hapticMode="light"
                            scaleTo={0.98}
                            className={`flex-row items-center justify-between px-4 py-3.5 rounded-2xl mb-1.5 ${
                                selectedLanguage === "system" ? "bg-accentMuted" : ""
                            }`}
                        >
                            <View className="flex-1 pr-3">
                                <Text className="text-text font-semibold text-[15px]">
                                    {t("settings.language.systemDefault")}
                                </Text>
                                <Text className="text-textSecondary text-xs mt-0.5">
                                    {t("settings.language.systemDescription", {
                                        language: phoneLanguageLabel,
                                    })}
                                </Text>
                            </View>

                            {selectedLanguage === "system" && (
                                <Ionicons name="checkmark" size={20} color={colors.accent} />
                            )}
                        </AnimatedPressable>

                        <View className="gap-1.5">
                            {LANGUAGE_OPTIONS.map((option) => {
                                const isSelected = selectedLanguage === option.code;

                                return (
                                    <AnimatedPressable
                                        key={option.code}
                                        onPress={() => handleSelect(option.code)}
                                        hapticMode="light"
                                        scaleTo={0.98}
                                        className={`flex-row items-center justify-between px-4 py-3.5 rounded-2xl ${
                                            isSelected ? "bg-accentMuted" : ""
                                        }`}
                                    >
                                        <View className="flex-1 pr-3">
                                            <Text className="text-text font-semibold text-[15px]">
                                                {option.nativeName}
                                            </Text>
                                            <Text className="text-textSecondary text-xs mt-0.5">
                                                {option.englishName}
                                            </Text>
                                        </View>

                                        {isSelected && (
                                            <Ionicons name="checkmark" size={20} color={colors.accent} />
                                        )}
                                    </AnimatedPressable>
                                );
                            })}
                        </View>
                    </ScrollView>

                    {/* Footer CTA */}
                    <TouchableOpacity
                        onPress={handleRequestLanguage}
                        activeOpacity={0.7}
                        className="items-center justify-center py-3 mt-4"
                    >
                        <Text className="text-accent font-medium text-sm">
                            {t("settings.language.missingLanguage")}
                        </Text>
                    </TouchableOpacity>
                </View>
            </View>
        </Modal>
    );
}