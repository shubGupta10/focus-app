import { SpringPressable } from "@/components/SpringPressable";
import Ionicons from "@expo/vector-icons/Ionicons";
import { Text, View } from "react-native";
import { useTheme } from "@/contexts/ThemeContext";
import { useTranslation } from "react-i18next";

interface OnboardingStep1IntroProps {
    onNext: () => void;
}

export function OnboardingStep1Intro({ onNext }: OnboardingStep1IntroProps) {
    const { t } = useTranslation();
    const { colors } = useTheme();

    return (
        <View className="flex-1 px-6 justify-between py-6">
            <View className="flex-1 justify-center">
                <Text className="text-text text-4xl font-black tracking-tight mb-3">
                    {t("onboarding.step1.title")}
                </Text>
                <Text className="text-textSecondary text-base leading-relaxed mb-10">
                    {t("onboarding.step1.subtitle")}
                </Text>

                <View className="space-y-6">
                    <View className="flex-row items-start mb-6">
                        <View className="w-10 h-10 rounded-xl bg-accentMuted items-center justify-center mr-4 mt-0.5">
                            <Ionicons name="hourglass-outline" size={22} color={colors.accent} />
                        </View>
                        <View className="flex-1">
                            <Text className="text-text font-bold text-lg mb-1">{t("onboarding.step1.feature1Title")}</Text>
                            <Text className="text-textSecondary text-sm leading-relaxed">
                                {t("onboarding.step1.feature1Body")}
                            </Text>
                        </View>
                    </View>

                    <View className="flex-row items-start mb-6">
                        <View className="w-10 h-10 rounded-xl bg-accentMuted items-center justify-center mr-4 mt-0.5">
                            <Ionicons name="shield-checkmark-outline" size={22} color={colors.accent} />
                        </View>
                        <View className="flex-1">
                            <Text className="text-text font-bold text-lg mb-1">{t("onboarding.step1.feature2Title")}</Text>
                            <Text className="text-textSecondary text-sm leading-relaxed">
                                {t("onboarding.step1.feature2Body")}
                            </Text>
                        </View>
                    </View>

                    <View className="flex-row items-start">
                        <View className="w-10 h-10 rounded-xl bg-accentMuted items-center justify-center mr-4 mt-0.5">
                            <Ionicons name="finger-print-outline" size={22} color={colors.accent} />
                        </View>
                        <View className="flex-1">
                            <Text className="text-text font-bold text-lg mb-1">{t("onboarding.step1.feature3Title")}</Text>
                            <Text className="text-textSecondary text-sm leading-relaxed">
                                {t("onboarding.step1.feature3Body")}
                            </Text>
                        </View>
                    </View>
                </View>
            </View>

            <SpringPressable
                animation="pill"
                onPress={onNext}
                hapticMode="medium"
                className="bg-accent py-4 rounded-full items-center justify-center mt-4"
                accessibilityRole="button"
                accessibilityLabel={t("onboarding.step1.cta")}
            >
                <Text className="text-accentForeground font-bold text-base">
                    {t("onboarding.step1.cta")}
                </Text>
            </SpringPressable>
        </View>
    );
}
