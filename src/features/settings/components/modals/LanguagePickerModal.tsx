import React from "react";
import { Modal, Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from "react-native";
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
                    intensity={isDarkMode ? 25 : 45}
                    tint={isDarkMode ? "dark" : "light"}
                    style={StyleSheet.absoluteFill}
                />
                <View style={{ backgroundColor: colors.scrim }} className="absolute inset-0" />
                <Pressable className="flex-1" onPress={onClose} />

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

                        <AnimatedPressable
                            onPress={onClose}
                            hapticMode="light"
                            scaleTo={0.88}
                            hitSlop={12}
                            className="w-9 h-9 rounded-full bg-surface items-center justify-center"
                            accessibilityRole="button"
                            accessibilityLabel={t("common.actions.close")}
                        >
                            <Ionicons name="close" size={18} color={colors.textSecondary} />
                        </AnimatedPressable>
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
                                selectedLanguage === "system" ? "bg-accent" : ""
                            }`}
                        >
                            <View className="flex-1 pr-3">
                                <Text
                                    className={`font-semibold text-[15px] ${
                                        selectedLanguage === "system" ? "text-accentForeground" : "text-text"
                                    }`}
                                >
                                    {t("settings.language.systemDefault")}
                                </Text>
                                <Text
                                    className={`text-xs mt-0.5 ${
                                        selectedLanguage === "system" ? "text-accentForeground" : "text-textSecondary"
                                    }`}
                                    style={selectedLanguage === "system" ? { opacity: 0.85 } : undefined}
                                >
                                    {t("settings.language.systemDescription", {
                                        language: phoneLanguageLabel,
                                    })}
                                </Text>
                            </View>

                            {selectedLanguage === "system" && (
                                <Ionicons name="checkmark" size={20} color={colors.accentForeground} />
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
                                            isSelected ? "bg-accent" : ""
                                        }`}
                                    >
                                        <View className="flex-1 pr-3">
                                            <Text
                                                className={`font-semibold text-[15px] ${
                                                    isSelected ? "text-accentForeground" : "text-text"
                                                }`}
                                            >
                                                {option.nativeName}
                                            </Text>
                                            <Text
                                                className={`text-xs mt-0.5 ${
                                                    isSelected ? "text-accentForeground" : "text-textSecondary"
                                                }`}
                                                style={isSelected ? { opacity: 0.85 } : undefined}
                                            >
                                                {option.englishName}
                                            </Text>
                                        </View>

                                        {isSelected && (
                                            <Ionicons name="checkmark" size={20} color={colors.accentForeground} />
                                        )}
                                    </AnimatedPressable>
                                );
                            })}
                        </View>
                    </ScrollView>

                    {/* Footer CTA */}
                    <AnimatedPressable
                        onPress={handleRequestLanguage}
                        hapticMode="light"
                        scaleTo={0.96}
                        className="items-center justify-center py-3 mt-4"
                    >
                        <Text className="text-accent font-medium text-sm">
                            {t("settings.language.missingLanguage")}
                        </Text>
                    </AnimatedPressable>
                </View>
            </View>
        </Modal>
    );
}