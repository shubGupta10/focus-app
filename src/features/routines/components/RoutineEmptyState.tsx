import { AnimatedPressable } from "@/components/AnimatedPressable";
import { useTheme } from "@/contexts/ThemeContext";
import { RoutineInput } from "@/types/routine";
import { formatRoutineDays, formatTime12Hour } from "@/utils/routineScheduler";
import Ionicons from "@expo/vector-icons/Ionicons";
import { ScrollView, Text, View } from "react-native";
import { useTranslation } from "react-i18next";

export type StarterTemplate = RoutineInput & {
    icon: keyof typeof Ionicons.glyphMap;
};

export const STARTER_TEMPLATES: StarterTemplate[] = [
    {
        name: "Workday Focus",
        start_time: "09:00",
        end_time: "17:00",
        days_of_week: "1,2,3,4,5",
        is_strict: false,
        icon: "briefcase-outline"
    },
    {
        name: "Bedtime Wind-down",
        start_time: "22:00",
        end_time: "06:00",
        days_of_week: "1,2,3,4,5,6,7",
        is_strict: false,
        icon: "moon-outline"
    }
];

interface RoutineEmptyStateProps {
    disabled?: boolean;
    onCreateCustom: () => void;
    onSelectTemplate: (template: StarterTemplate) => void;
}

export function RoutineEmptyState({
    disabled = false,
    onCreateCustom,
    onSelectTemplate
}: RoutineEmptyStateProps) {
    const { t } = useTranslation();
    const { colors } = useTheme();

    const templates: StarterTemplate[] = [
        {
            name: t("routines.empty.templates.workday"),
            start_time: "09:00",
            end_time: "17:00",
            days_of_week: "1,2,3,4,5",
            is_strict: false,
            icon: "briefcase-outline"
        },
        {
            name: t("routines.empty.templates.bedtime"),
            start_time: "22:00",
            end_time: "06:00",
            days_of_week: "1,2,3,4,5,6,7",
            is_strict: false,
            icon: "moon-outline"
        }
    ];

    return (
        <ScrollView
            className="flex-1 px-6"
            contentContainerStyle={{ paddingBottom: 60 }}
            showsVerticalScrollIndicator={false}
        >
            <View className="items-center pt-8 pb-8">
                <View className="w-16 h-16 rounded-3xl bg-surfaceElevated items-center justify-center mb-4">
                    <Ionicons name="calendar-outline" size={28} color={colors.accent} />
                </View>
                <Text className="text-text font-black text-2xl text-center tracking-tight mb-2">
                    {t("routines.empty.title")}
                </Text>
                <Text className="text-textSecondary text-sm text-center leading-relaxed px-4 max-w-xs">
                    {t("routines.empty.description")}
                </Text>

                <AnimatedPressable
                    onPress={onCreateCustom}
                    disabled={disabled}
                    hapticMode="medium"
                    scaleTo={0.92}
                    className={`mt-6 flex-row items-center bg-accent px-7 py-3.5 rounded-full ${disabled ? "opacity-50" : ""}`}
                    accessibilityRole="button"
                    accessibilityState={{ disabled }}
                    accessibilityLabel={t("routines.empty.createA11y")}
                >
                    <Ionicons name="add" size={20} color={colors.accentForeground} style={{ marginRight: 6 }} />
                    <Text className="text-accentForeground font-bold text-sm">
                        {t("routines.empty.createButton")}
                    </Text>
                </AnimatedPressable>
            </View>

            <View className="mt-4 mb-1">
                <Text className="text-accent font-bold text-sm tracking-widest uppercase mb-3 ml-2">
                    {t("routines.empty.suggestedTemplates")}
                </Text>
            </View>

            <View className="space-y-3">
                {templates.map((template) => (
                    <AnimatedPressable
                        key={template.name}
                        onPress={() => onSelectTemplate(template)}
                        disabled={disabled}
                        hapticMode="light"
                        scaleTo={0.98}
                        className={`bg-surfaceElevated rounded-[24px] p-5 mb-3 border border-border ${disabled ? "opacity-55" : ""}`}
                        style={{
                            elevation: 2,
                            shadowColor: "#000",
                            shadowOffset: { width: 0, height: 4 },
                            shadowOpacity: 0.06,
                            shadowRadius: 10,
                        }}
                        accessibilityRole="button"
                        accessibilityState={{ disabled }}
                        accessibilityLabel={t("routines.empty.useTemplateA11y", { name: template.name })}
                    >
                        <View className="flex-row items-center justify-between">
                            <View className="flex-row items-center flex-1 mr-3">
                                <View className="w-11 h-11 rounded-2xl bg-surface items-center justify-center mr-3.5">
                                    <Ionicons name={template.icon} size={22} color={colors.accent} />
                                </View>
                                <View className="flex-1">
                                    <Text className="text-text font-bold text-base mb-0.5">
                                        {template.name}
                                    </Text>
                                    <Text className="text-textSecondary text-xs font-medium">
                                        {formatTime12Hour(template.start_time)} – {formatTime12Hour(template.end_time)} · {formatRoutineDays(template.days_of_week)}
                                    </Text>
                                </View>
                            </View>

                            <View className="bg-accent px-3.5 py-1.5 rounded-full">
                                <Text className="text-accentForeground font-bold text-xs">
                                    {t("routines.empty.useButton")}
                                </Text>
                            </View>
                        </View>
                    </AnimatedPressable>
                ))}
            </View>
        </ScrollView>
    );
}
