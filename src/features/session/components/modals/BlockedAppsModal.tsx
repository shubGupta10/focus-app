import { AnimatedPressable } from "@/components/AnimatedPressable";
import { useTheme } from "@/contexts/ThemeContext";
import { useAppStore } from "@/store/useAppStore";
import Ionicons from "@expo/vector-icons/Ionicons";
import { BlurView } from "expo-blur";
import { Image } from "expo-image";
import { useMemo } from "react";
import { Modal, Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useTranslation } from "react-i18next";

interface BlockedAppsModalProps {
    visible: boolean;
    onClose: () => void;
    isStrict?: boolean;
}

export function BlockedAppsModal({ visible, onClose, isStrict }: BlockedAppsModalProps) {
    const { t } = useTranslation();
    const { colors, isDarkMode, activeStyle } = useTheme();
    const insets = useSafeAreaInsets();
    const { height } = useWindowDimensions();
    const installedApps = useAppStore(state => state.installedApps);
    const selectedApps = useAppStore(state => state.selectedApps);

    const blockedApps = useMemo(() => {
        return installedApps.filter(app => selectedApps.includes(app.packageName));
    }, [installedApps, selectedApps]);

    if (!visible) return null;

    const listMaxHeight = Math.min(Math.max(height * 0.54, 340), 460);

    return (
        <Modal transparent animationType="slide" visible={visible} onRequestClose={onClose}>
            <View className="flex-1 justify-end">
                <BlurView
                    intensity={isDarkMode ? 25 : 45}
                    tint={isDarkMode ? "dark" : "light"}
                    style={StyleSheet.absoluteFill}
                />
                <View style={{ backgroundColor: colors.scrim }} className="absolute inset-0" />
                <Pressable style={{ flex: 1 }} onPress={onClose} />

                <View
                    className="bg-surfaceElevated rounded-t-[32px] border-t border-border px-6 pt-3"
                    style={[{ paddingBottom: Math.max(insets.bottom + 16, 24) }, activeStyle]}
                >
                    <View className="w-10 h-1 bg-border rounded-full self-center mb-5" />

                    <View className="flex-row justify-between items-center mb-4">
                        <View className="flex-row items-center flex-1 mr-3">
                            <View className="w-10 h-10 rounded-2xl bg-accentMuted items-center justify-center mr-3">
                                <Ionicons name="shield-checkmark" size={18} color={colors.accent} />
                            </View>

                            <View className="flex-1">
                                <View className="flex-row items-center gap-2">
                                    <Text className="text-text text-xl font-black tracking-tight shrink" numberOfLines={1}>
                                        {t("home.blockedAppsModal.title")}
                                    </Text>
                                    <View className="bg-surface px-2 py-0.5 rounded-full">
                                        <Text className="text-textSecondary text-[11px] font-bold tabular-nums">
                                            {blockedApps.length}
                                        </Text>
                                    </View>
                                </View>

                                <Text className="text-textSecondary text-xs font-medium mt-0.5" numberOfLines={2}>
                                    {isStrict ? t("home.blockedAppsModal.strictSubtitle") : t("home.blockedAppsModal.activeSubtitle")}
                                </Text>
                            </View>
                        </View>

                        <AnimatedPressable
                            className="w-10 h-10 rounded-full bg-surface items-center justify-center"
                            hapticMode="light"
                            scaleTo={0.88}
                            onPress={onClose}
                            hitSlop={12}
                            accessibilityRole="button"
                            accessibilityLabel={t("common.actions.closeModal")}
                        >
                            <Ionicons name="close" size={20} color={colors.textSecondary} />
                        </AnimatedPressable>
                    </View>

                    <ScrollView
                        showsVerticalScrollIndicator={false}
                        style={{ maxHeight: listMaxHeight }}
                        className="my-1"
                        contentContainerStyle={{ paddingVertical: 4 }}
                    >
                        {blockedApps.length === 0 ? (
                            <View className="py-12 items-center justify-center">
                                <View className="w-12 h-12 rounded-2xl bg-surface items-center justify-center mb-2.5">
                                    <Ionicons name="apps-outline" size={24} color={colors.textMuted} />
                                </View>
                                <Text className="text-textSecondary text-sm font-medium">
                                    {t("home.blockedAppsModal.empty")}
                                </Text>
                            </View>
                        ) : (
                            blockedApps.map((app, index) => {
                                const isFirst = index === 0;
                                const isLast = index === blockedApps.length - 1;
                                const topRadius = isFirst ? 24 : 6;
                                const bottomRadius = isLast ? 24 : 6;

                                return (
                                    <View
                                        key={app.packageName}
                                        className={`flex-row items-center justify-between p-4 bg-surface ${isLast ? "" : "mb-[2px]"}`}
                                        style={{
                                            borderTopLeftRadius: topRadius,
                                            borderTopRightRadius: topRadius,
                                            borderBottomLeftRadius: bottomRadius,
                                            borderBottomRightRadius: bottomRadius,
                                        }}
                                    >
                                        <View className="flex-row items-center flex-1 mr-3">
                                            {app.icon ? (
                                                <Image
                                                    source={{ uri: `data:image/png;base64,${app.icon}` }}
                                                    style={{ width: 44, height: 44, borderRadius: 12, marginRight: 14 }}
                                                />
                                            ) : (
                                                <View className="w-11 h-11 rounded-xl bg-surfaceElevated items-center justify-center mr-3.5">
                                                    <Ionicons name="apps" size={20} color={colors.textMuted} />
                                                </View>
                                            )}

                                            <Text className="text-text font-bold text-base flex-1" numberOfLines={1}>
                                                {app.name}
                                            </Text>
                                        </View>

                                        <View className="flex-row items-center bg-surfaceElevated px-2.5 py-1 rounded-full">
                                            <Ionicons name="lock-closed" size={11} color={colors.textSecondary} style={{ marginRight: 4 }} />
                                            <Text className="text-textSecondary text-[11px] font-semibold">
                                                {t("home.blockedAppsModal.badge")}
                                            </Text>
                                        </View>
                                    </View>
                                );
                            })
                        )}
                    </ScrollView>

                    <AnimatedPressable
                        onPress={onClose}
                        hapticMode="light"
                        scaleTo={0.97}
                        className="w-full bg-accent py-4 rounded-full items-center justify-center mt-3"
                    >
                        <Text className="text-accentForeground font-bold text-base">
                            {t("home.blockedAppsModal.backButton")}
                        </Text>
                    </AnimatedPressable>
                </View>
            </View>
        </Modal>
    );
}