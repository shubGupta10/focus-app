import { ThemeColors, useTheme } from "@/contexts/ThemeContext";
import { useDynamicReducedMotion } from "@/hooks/useDynamicReducedMotion";
import { useFocusEngine } from "@/hooks/useFocusEngine";
import Ionicons from "@expo/vector-icons/Ionicons";
import { Tabs } from "expo-router";
import { useEffect } from "react";
import { View } from "react-native";
import Animated, {
    clamp,
    useAnimatedStyle,
    useSharedValue,
    withSpring,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useTranslation } from "react-i18next";

function TabIcon({
    focused,
    name,
    outlineName,
    badgeCount,
    colors,
    reducedMotion,
}: {
    focused: boolean;
    name: keyof typeof Ionicons.glyphMap;
    outlineName: keyof typeof Ionicons.glyphMap;
    badgeCount?: number;
    colors: ThemeColors;
    reducedMotion: boolean;
}) {
    const progress = useSharedValue(focused ? 1 : 0);

    useEffect(() => {
        if (reducedMotion) {
            progress.value = focused ? 1 : 0;
            return;
        }
        progress.value = withSpring(focused ? 1 : 0, {
            damping: 16,
            stiffness: 260,
            mass: 0.8,
        });
    }, [focused, progress, reducedMotion]);

    const pillStyle = useAnimatedStyle(() => ({
        opacity: clamp(progress.value, 0, 1),
        transform: [{ scaleX: 0.65 + 0.35 * progress.value }],
    }));

    return (
        <View className="items-center justify-center">
            <View className="w-16 h-8 items-center justify-center">
                <Animated.View
                    pointerEvents="none"
                    style={[
                        {
                            position: "absolute",
                            width: 64,
                            height: 32,
                            borderRadius: 16,
                            backgroundColor: colors.accent,
                        },
                        pillStyle,
                    ]}
                />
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
    const engine = useFocusEngine(true);
    const { colors } = useTheme();
    const reducedMotion = useDynamicReducedMotion();
    const insets = useSafeAreaInsets();
    const { t } = useTranslation();


    return (
        <Tabs
            detachInactiveScreens={false}
            screenOptions={{
                headerShown: false,
                animation: "fade",
                tabBarHideOnKeyboard: true,
                sceneStyle: {
                    backgroundColor: colors.background,
                },
                tabBarStyle: {
                    backgroundColor: colors.surface,
                    borderTopWidth: 1,
                    borderTopColor: colors.border,
                    height: 72 + insets.bottom,
                    paddingTop: 8,
                    paddingBottom: insets.bottom > 0 ? insets.bottom + 4 : 8,
                    elevation: 0,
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
                            reducedMotion={reducedMotion}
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
                            reducedMotion={reducedMotion}
                        />
                    )
                }}
            />

            <Tabs.Screen
                name="apps"
                options={{
                    title: t("tabs.apps"),
                    tabBarAccessibilityLabel:
                        engine.selectedApps.length === 0
                            ? `${t("tabs.a11y.apps")}, ${t("apps.list.emptyBlockedTitle", { defaultValue: "No apps selected" })}`
                            : t("tabs.a11y.apps"),
                    tabBarIcon: ({ focused }) => (
                        <TabIcon
                            focused={focused}
                            name="apps"
                            outlineName="apps-outline"
                            badgeCount={engine.selectedApps.length === 0 ? 1 : undefined}
                            colors={colors}
                            reducedMotion={reducedMotion}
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
                            reducedMotion={reducedMotion}
                        />
                    ),
                }}
            />
        </Tabs>
    );
}