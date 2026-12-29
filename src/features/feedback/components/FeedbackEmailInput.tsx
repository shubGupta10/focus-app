import { useTheme } from "@/contexts/ThemeContext";
import { Text, TextInput, View } from "react-native";
import { useTranslation } from "react-i18next";

interface FeedbackEmailInputProps {
    email: string;
    onChangeEmail: (val: string) => void;
}

export function FeedbackEmailInput({ email, onChangeEmail }: FeedbackEmailInputProps) {
    const { t } = useTranslation();
    const { colors } = useTheme();

    return (
        <View className="mb-6">
            <View className="flex-row justify-between items-center mb-2.5 px-2">
                <Text className="text-accent font-bold text-[13px]">{t("feedback.emailTitle")}</Text>
                <Text className="text-textMuted text-xs font-medium">{t("feedback.optional")}</Text>
            </View>
            <View className="bg-surfaceElevated rounded-3xl px-5 py-4 mb-2">
                <TextInput
                    value={email}
                    onChangeText={onChangeEmail}
                    keyboardType="email-address"
                    autoCapitalize="none"
                    autoCorrect={false}
                    placeholder={t("feedback.emailPlaceholder")}
                    placeholderTextColor={colors.textMuted}
                    style={{
                        color: colors.text,
                        fontSize: 15,
                        padding: 0,
                    }}
                />
            </View>
            <Text className="text-xs text-textMuted px-1 leading-4">
                {t("feedback.emailHelper")}
            </Text>
        </View>
    );
}
