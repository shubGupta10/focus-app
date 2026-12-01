import { useTheme } from "@/contexts/ThemeContext";
import { Text, TextInput, View } from "react-native";
import { FeedbackCategory } from "../types";
import { useTranslation } from "react-i18next";

interface FeedbackMessageInputProps {
    selectedType: FeedbackCategory;
    message: string;
    onChangeMessage: (val: string) => void;
}

export function FeedbackMessageInput({
    selectedType,
    message,
    onChangeMessage,
}: FeedbackMessageInputProps) {
    const { t } = useTranslation();
    const { colors } = useTheme();

    const getPromptLabel = () => {
        if (selectedType === "bug") return t("feedback.prompts.bug");
        if (selectedType === "feature") return t("feedback.prompts.feature");
        return t("feedback.prompts.feedback");
    };

    return (
        <View className="mb-6">
            <Text className="text-text font-bold text-base mb-3">
                {getPromptLabel()}
            </Text>
            <View
                className="bg-surfaceElevated border border-border rounded-3xl p-5 min-h-[200px] justify-between shadow-sm"
                style={{
                    elevation: 2,
                    shadowColor: "#000",
                    shadowOffset: { width: 0, height: 4 },
                    shadowOpacity: 0.04,
                    shadowRadius: 10,
                }}
            >
                <TextInput
                    value={message}
                    onChangeText={onChangeMessage}
                    multiline
                    textAlignVertical="top"
                    placeholder={t("feedback.messagePlaceholder")}
                    placeholderTextColor={colors.textMuted}
                    style={{
                        color: colors.text,
                        fontSize: 15,
                        lineHeight: 24,
                        minHeight: 130,
                    }}
                />
                <Text className="text-xs text-textMuted tabular-nums text-right font-medium mt-2">
                    {message.length} / 3000
                </Text>
            </View>
        </View>
    );
}
