import { useAppStore } from "@/store/useAppStore";
import * as Haptics from "expo-haptics";
import { ReactNode, useEffect } from "react";
import { Pressable, PressableProps, ViewStyle, StyleProp } from "react-native";
import Animated, { useAnimatedStyle, useSharedValue, withSpring, withTiming } from "react-native-reanimated";

const AnimatedPressableComponent = Animated.createAnimatedComponent(Pressable);

interface AnimatedPressableProps extends Omit<PressableProps, 'style'> {
    children: ReactNode;
    hapticMode?: 'light' | 'medium' | 'heavy' | 'success' | 'error' | 'none';
    scaleTo?: number;
    className?: string;
    style?: StyleProp<ViewStyle>;
}

export function AnimatedPressable({
    children,
    hapticMode = 'light',
    scaleTo = 0.86,
    className,
    style,
    disabled,
    onPressIn,
    onPressOut,
    onPress,
    ...rest
}: AnimatedPressableProps) {
    const scale = useSharedValue(1);
    const opacity = useSharedValue(1);
    const isDisabled = Boolean(disabled);

    useEffect(() => {
        if (isDisabled) {
            scale.value = 1;
            opacity.value = 1;
        }
    }, [isDisabled, scale, opacity]);

    const animatedStyle = useAnimatedStyle(() => {
        if (isDisabled) {
            return {
                transform: [{ scale: scale.value }],
            };
        }
        return {
            transform: [{ scale: scale.value }],
            opacity: opacity.value,
        };
    });

    const triggerHaptic = () => {
        if (!useAppStore.getState().hapticsEnabled) return;

        switch (hapticMode) {
            case 'light':
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
                break;

            case 'medium':
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
                break;

            case 'heavy':
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy).catch(() => {});
                break;

            case 'success':
                Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
                break;

            case 'error':
                Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(() => {});
                break;

            case 'none':
            default:
                break;
        }
    };

    return (
        <AnimatedPressableComponent
            className={className}
            style={[style, animatedStyle]}
            disabled={disabled}
            onPressIn={(e) => {
                if (!disabled) {
                    scale.set(withSpring(scaleTo, {
                        damping: 15, stiffness: 300
                    }));
                    opacity.set(withTiming(0.8, {
                        duration: 100
                    }));
                }
                if (onPressIn) onPressIn(e);
            }}

            onPressOut={(e) => {
                scale.set(withSpring(1, {
                    damping: 15, stiffness: 300
                }));
                opacity.set(withTiming(1, {
                    duration: 150
                }));
                if (onPressOut) onPressOut(e);
            }}

            onPress={(e) => {
                if (!disabled) {
                    triggerHaptic();
                    if (onPress) onPress(e);
                }
            }}
            {...rest}
        >
            {children}
        </AnimatedPressableComponent>
    );
}