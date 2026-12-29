import { AnimatedPressable } from "@/components/AnimatedPressable";
import { useTheme } from "@/contexts/ThemeContext";
import { useDynamicReducedMotion } from "@/hooks/useDynamicReducedMotion";
import Ionicons from "@expo/vector-icons/Ionicons";
import { ReactNode, useEffect, useRef, useState } from "react";
import { Modal, Pressable, Text, View } from "react-native";
import Animated, {
    runOnJS,
    useAnimatedStyle,
    useSharedValue,
    withSpring,
    withTiming,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useTranslation } from "react-i18next";

interface InfoSheetProps {
    title: string;
    description: string;
    children?: ReactNode;
}

export function InfoSheet({ title, description, children }: InfoSheetProps) {
    const { t } = useTranslation();
    const { colors, activeStyle } = useTheme();
    const reducedMotion = useDynamicReducedMotion();
    const reducedMotionRef = useRef(reducedMotion);
    const insets = useSafeAreaInsets();
    const [isVisible, setIsVisible] = useState(false);

    const fadeAnim = useSharedValue(0);
    const slideAnim = useSharedValue(500);

    useEffect(() => {
        reducedMotionRef.current = reducedMotion;
    }, [reducedMotion]);

    useEffect(() => {
        if (isVisible) {
            if (reducedMotionRef.current) {
                fadeAnim.set(1);
                slideAnim.set(0);
            } else {
                fadeAnim.set(withTiming(1, { duration: 200 }));
                slideAnim.set(withSpring(0, { damping: 20, stiffness: 220, mass: 0.9 }));
            }
        }
    }, [isVisible, fadeAnim, slideAnim]);

    const closeSheet = () => {
        if (reducedMotion) {
            fadeAnim.set(0);
            slideAnim.set(500);
            setIsVisible(false);
            return;
        }
        fadeAnim.set(withTiming(0, { duration: 180 }));
        slideAnim.set(withTiming(500, { duration: 180 }, (finished) => {
            if (finished) {
                runOnJS(setIsVisible)(false);
            }
        }));
    };

    const scrimStyle = useAnimatedStyle(() => ({
        opacity: fadeAnim.value,
    }));

    const sheetStyle = useAnimatedStyle(() => ({
        transform: [{ translateY: slideAnim.value }],
    }));

    return (
        <>
            <AnimatedPressable
                onPress={() => setIsVisible(true)}
                hapticMode="light"
                scaleTo={0.88}
                hitSlop={10}
                className="w-8 h-8 rounded-full bg-surfaceElevated items-center justify-center"
                accessibilityRole="button"
                accessibilityLabel={t("common.a11y.moreInfo", { title })}
            >
                <Ionicons name="information-circle-outline" size={18} color={colors.textSecondary} />
            </AnimatedPressable>

            <Modal transparent={true} visible={isVisible} animationType="none" onRequestClose={closeSheet}>
                <View className="flex-1 justify-end">

                    <Animated.View
                        style={[scrimStyle, { backgroundColor: colors.scrim }]}
                        className="absolute inset-0"
                    >
                        <Pressable className="flex-1" onPress={closeSheet} />
                    </Animated.View>


                    <Animated.View
                        style={[
                            sheetStyle,
                            {
                                paddingBottom: Math.max(insets.bottom + 16, 28)
                            },
                            activeStyle
                        ]}
                        className="bg-surfaceElevated rounded-t-[32px] border-t border-border px-6 pt-3 mt-24"
                    >

                        <View className="w-10 h-1 bg-border rounded-full self-center mb-5" />

                        <Text className="text-text font-black text-2xl mb-3 tracking-tight">{title}</Text>
                        <Text className="text-textSecondary text-sm leading-relaxed mb-6 font-medium">{description}</Text>

                        {children}

                        <AnimatedPressable
                            onPress={closeSheet}
                            hapticMode="light"
                            scaleTo={0.96}
                            className="mt-2 bg-accent py-4 rounded-full items-center"
                            accessibilityRole="button"
                            accessibilityLabel={t("common.a11y.dismissSheet")}
                        >
                            <Text className="text-accentForeground font-bold text-base">{t("common.actions.gotIt")}</Text>
                        </AnimatedPressable>
                    </Animated.View>
                </View>
            </Modal>
        </>
    );
}