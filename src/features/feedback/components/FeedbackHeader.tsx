import { AnimatedPressable } from "@/components/AnimatedPressable";
import { useTheme } from "@/contexts/ThemeContext";
import Ionicons from "@expo/vector-icons/Ionicons";
import { Text, View } from "react-native";
import { useTranslation } from "react-i18next";

interface FeedbackHeaderProps {
    onBack: () => void;
}

export function FeedbackHeader({ onBack }: FeedbackHeaderProps) {
    const { t } = useTranslation();
    const { colors } = useTheme();

    return (
        <View className="flex-row items-center px-6 pt-5 pb-3">
            <AnimatedPressable
                onPress={onBack}
                scaleTo={0.88}
                hapticMode="light"
                hitSlop={4}
                className="w-11 h-11 rounded-full bg-surfaceElevated items-center justify-center mr-4"
                accessibilityRole="button"
                accessibilityLabel={t("common.actions.goBack")}
            >
                <Ionicons name="chevron-back" size={20} color={colors.text} />
            </AnimatedPressable>

            <Text className="text-text font-black text-2xl tracking-tight flex-1" numberOfLines={1}>
                {t("feedback.title")}
            </Text>
        </View>
    );
}
