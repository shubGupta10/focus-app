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
            <Text className="text-accent font-bold text-[13px] mb-2.5 ml-2">
                {getPromptLabel()}
            </Text>
            <View className="bg-surfaceElevated rounded-3xl p-5 min-h-[200px] justify-between">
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
