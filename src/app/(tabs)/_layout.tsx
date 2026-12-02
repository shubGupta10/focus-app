import { ThemeColors, useTheme } from "@/contexts/ThemeContext";
import { useFocusEngine } from "@/hooks/useFocusEngine";
import Ionicons from "@expo/vector-icons/Ionicons";
import { Tabs } from "expo-router";
import { StyleSheet, View } from "react-native";
import { useRef } from "react";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useTranslation } from "react-i18next";

function TabIcon({
    focused,
    name,
    outlineName,
    badgeCount,
    colors,
}: {
    focused: boolean;
    name: keyof typeof Ionicons.glyphMap;
    outlineName: keyof typeof Ionicons.glyphMap;
    badgeCount?: number;
    colors: ThemeColors;
}) {
    return (
        <View className="items-center justify-center">
            <View
                className="w-16 h-8 items-center justify-center"
                style={{
                    backgroundColor: focused ? colors.accent : "transparent",
                    borderRadius: 16,
                }}
            >
                <Ionicons
                    name={focused ? name : outlineName}
                    size={22}
                    color={focused ? colors.accentForeground : colors.textSecondary}
                />
            </View>
            {badgeCount !== undefined && badgeCount > 0 && (
                <View
                    className="absolute top-0 right-3 w-2.5 h-2.5 rounded-full border-[1.5px]"
                    style={{
                        backgroundColor: colors.warning,
                        borderColor: colors.surface,
                    }}
                />
            )}
        </View>
    );
}

export default function TabLayout() {
    const loggedRender = useRef(false);
    if (!loggedRender.current) {
        loggedRender.current = true;
        console.warn("[BOOT] 3e: TabLayout render");
    }
    const engine = useFocusEngine(true);
    const { colors, isDarkMode } = useTheme();
    const insets = useSafeAreaInsets();
    const { t } = useTranslation();


    return (
        <Tabs
            detachInactiveScreens={false}
            screenOptions={{
                headerShown: false,
                animation: "none",
                tabBarHideOnKeyboard: true,
                sceneStyle: {
                    backgroundColor: colors.background,
                },
                tabBarStyle: {
                    backgroundColor: colors.surface,
                    borderTopWidth: 1,
                    borderTopColor: colors.border,
                    height: 80 + insets.bottom,
                    paddingTop: 10,
                    paddingBottom: insets.bottom > 0 ? insets.bottom + 6 : 10,
                    elevation: 8,
                    shadowColor: "#000",
                    shadowOffset: { width: 0, height: -3 },
                    shadowOpacity: isDarkMode ? 0.35 : 0.08,
                    shadowRadius: 6,
                },
                tabBarShowLabel: true,
                tabBarLabelStyle: {
                    fontFamily: "Inter_500Medium",
                    fontSize: 11,
                    fontWeight: "400",
                    letterSpacing: 0.2,
                    marginTop: 4,
                },
                tabBarActiveTintColor: colors.text,
                tabBarInactiveTintColor: colors.textSecondary,
                tabBarItemStyle: {
                    alignItems: "center",
                    justifyContent: "center",
                },
            }}
        >
            <Tabs.Screen
                name="index"
                options={{
                    title: t("tabs.home"),
                    tabBarAccessibilityLabel: t("tabs.a11y.home"),
                    tabBarIcon: ({ focused }) => (
                        <TabIcon
                            focused={focused}
                            name="home"
                            outlineName="home-outline"
                            colors={colors}
                        />
                    ),
                }}
            />

            <Tabs.Screen
                name="routines"
                options={{
                    title: t("tabs.routines"),
                    tabBarAccessibilityLabel: t("tabs.a11y.routines"),
                    tabBarIcon: ({ focused }) => (
                        <TabIcon
                            focused={focused}
                            name="calendar"
                            outlineName="calendar-outline"
                            colors={colors}
                        />
                    )
                }}
            />

            <Tabs.Screen
                name="apps"
                options={{
                    title: t("tabs.apps"),
                    tabBarAccessibilityLabel: t("tabs.a11y.apps"),
                    tabBarIcon: ({ focused }) => (
                        <TabIcon
                            focused={focused}
                            name="apps"
                            outlineName="apps-outline"
                            badgeCount={engine.selectedApps.length === 0 ? 1 : undefined}
                            colors={colors}
                        />
                    ),
                }}
            />

            <Tabs.Screen
                name="progress"
                options={{
                    title: t("tabs.progress"),
                    tabBarAccessibilityLabel: t("tabs.a11y.progress"),
                    tabBarIcon: ({ focused }) => (
                        <TabIcon
                            focused={focused}
                            name="bar-chart"
                            outlineName="bar-chart-outline"
                            colors={colors}
                        />
                    ),
                }}
            />
        </Tabs>
    );
}