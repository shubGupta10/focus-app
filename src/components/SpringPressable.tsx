import { useDynamicReducedMotion } from "@/hooks/useDynamicReducedMotion";
import { useAppStore } from "@/store/useAppStore";
import * as Haptics from "expo-haptics";
import { ReactNode, useEffect, useRef } from "react";
import {
    GestureResponderEvent,
    Pressable,
    PressableProps,
    StyleProp,
    ViewStyle,
} from "react-native";
import Animated, {
    useAnimatedStyle,
    useSharedValue,
    withSpring,
} from "react-native-reanimated";

const AnimatedPressableBase = Animated.createAnimatedComponent(Pressable);

export type PressPreset =
    | "orb"
    | "pill"
    | "card"
    | "icon"
    | "tile"
    | "row"
    | "segment"
    | "soft";

export type HapticMode =
    | "light"
    | "medium"
    | "heavy"
    | "success"
    | "error"
    | "none";

interface SpringConfig {
    damping: number;
    stiffness: number;
    mass: number;
}

interface PresetConfig {
    scaleTo: number;
    opacityTo: number;
    morphRadius: boolean;
    defaultBaseRadius: number;
    defaultPressedRadius: number;
    spatialSpring: SpringConfig;
    effectsSpring: SpringConfig;
    defaultHaptic: HapticMode;
}

const FAST_SPATIAL: SpringConfig = { stiffness: 420, damping: 22, mass: 0.7 };
const DEFAULT_SPATIAL: SpringConfig = { stiffness: 320, damping: 20, mass: 0.8 };
const SLOW_SPATIAL: SpringConfig = { stiffness: 220, damping: 16, mass: 0.9 };
const EFFECTS_SPRING: SpringConfig = { stiffness: 500, damping: 40, mass: 0.8 };

export const PRESS_PRESETS: Record<PressPreset, PresetConfig> = {
    orb: {
        scaleTo: 0.94,
        opacityTo: 1,
        morphRadius: true,
        defaultBaseRadius: 96,
        defaultPressedRadius: 68,
        spatialSpring: SLOW_SPATIAL,
        effectsSpring: EFFECTS_SPRING,
        defaultHaptic: "medium",
    },
    pill: {
        scaleTo: 0.96,
        opacityTo: 0.96,
        morphRadius: true,
        defaultBaseRadius: 28,
        defaultPressedRadius: 12,
        spatialSpring: DEFAULT_SPATIAL,
        effectsSpring: EFFECTS_SPRING,
        defaultHaptic: "light",
    },
    card: {
        scaleTo: 0.975,
        opacityTo: 0.96,
        morphRadius: true,
        defaultBaseRadius: 24,
        defaultPressedRadius: 16,
        spatialSpring: DEFAULT_SPATIAL,
        effectsSpring: EFFECTS_SPRING,
        defaultHaptic: "light",
    },
    icon: {
        scaleTo: 0.9,
        opacityTo: 0.92,
        morphRadius: true,
        defaultBaseRadius: 22,
        defaultPressedRadius: 12,
        spatialSpring: FAST_SPATIAL,
        effectsSpring: EFFECTS_SPRING,
        defaultHaptic: "light",
    },
    tile: {
        scaleTo: 0.93,
        opacityTo: 0.95,
        morphRadius: true,
        defaultBaseRadius: 16,
        defaultPressedRadius: 24,
        spatialSpring: FAST_SPATIAL,
        effectsSpring: EFFECTS_SPRING,
        defaultHaptic: "light",
    },
    row: {
        scaleTo: 0.985,
        opacityTo: 0.9,
        morphRadius: false,
        defaultBaseRadius: 0,
        defaultPressedRadius: 0,
        spatialSpring: FAST_SPATIAL,
        effectsSpring: EFFECTS_SPRING,
        defaultHaptic: "light",
    },
    segment: {
        scaleTo: 0.96,
        opacityTo: 0.94,
        morphRadius: false,
        defaultBaseRadius: 0,
        defaultPressedRadius: 0,
        spatialSpring: FAST_SPATIAL,
        effectsSpring: EFFECTS_SPRING,
        defaultHaptic: "light",
    },
    soft: {
        scaleTo: 0.97,
        opacityTo: 0.72,
        morphRadius: false,
        defaultBaseRadius: 0,
        defaultPressedRadius: 0,
        spatialSpring: FAST_SPATIAL,
        effectsSpring: EFFECTS_SPRING,
        defaultHaptic: "light",
    },
};

export interface SpringPressableProps extends Omit<PressableProps, "style"> {
    children: ReactNode;
    animation?: PressPreset;
    scaleTo?: number;
    opacityTo?: number;
    baseRadius?: number;
    pressedRadius?: number;
    hapticMode?: HapticMode;
    className?: string;
    style?: StyleProp<ViewStyle>;
}

function triggerHaptic(mode: HapticMode) {
    if (mode === "none" || !useAppStore.getState().hapticsEnabled) return;

    switch (mode) {
        case "light":
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
            break;
        case "medium":
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
            break;
        case "heavy":
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy).catch(() => {});
            break;
        case "success":
            Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
            break;
        case "error":
            Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(() => {});
            break;
        default:
            break;
    }
}

export function SpringPressable({
    children,
    animation = "pill",
    scaleTo,
    opacityTo,
    baseRadius,
    pressedRadius,
    hapticMode,
    className,
    style,
    disabled,
    onPressIn,
    onPressOut,
    onPress,
    ...rest
}: SpringPressableProps) {
    const reducedMotion = useDynamicReducedMotion();
    const config = PRESS_PRESETS[animation];

    const targetScale = scaleTo ?? config.scaleTo;
    const targetOpacity = opacityTo ?? config.opacityTo;
    const restingRadius = baseRadius ?? config.defaultBaseRadius;
    const targetRadius = pressedRadius ?? config.defaultPressedRadius;
    const activeHaptic = hapticMode ?? config.defaultHaptic;
    const shouldMorphRadius = config.morphRadius;

    const scale = useSharedValue(1);
    const opacity = useSharedValue(1);
    const radius = useSharedValue(restingRadius);
    const isPressedRef = useRef(false);
    const isDisabled = Boolean(disabled);

    useEffect(() => {
        if (isDisabled) {
            isPressedRef.current = false;
            scale.set(1);
            opacity.set(1);
            if (shouldMorphRadius) {
                radius.set(restingRadius);
            }
        }
    }, [isDisabled, scale, opacity, shouldMorphRadius, restingRadius, radius]);

    useEffect(() => {
        if (!shouldMorphRadius || isPressedRef.current) return;
        radius.set(
            reducedMotion
                ? restingRadius
                : withSpring(restingRadius, config.spatialSpring)
        );
    }, [restingRadius, shouldMorphRadius, reducedMotion, config.spatialSpring, radius]);

    const animatedStyle = useAnimatedStyle(() => {
        if (isDisabled) {
            return shouldMorphRadius
                ? { transform: [{ scale: scale.value }], borderRadius: radius.value }
                : { transform: [{ scale: scale.value }] };
        }
        if (shouldMorphRadius) {
            return {
                transform: [{ scale: scale.value }],
                opacity: opacity.value,
                borderRadius: radius.value,
            };
        }
        return {
            transform: [{ scale: scale.value }],
            opacity: opacity.value,
        };
    });

    const handlePressIn = (e: GestureResponderEvent) => {
        if (!disabled) {
            isPressedRef.current = true;
            if (reducedMotion) {
                opacity.set(targetOpacity);
            } else {
                scale.set(withSpring(targetScale, config.spatialSpring));
                opacity.set(withSpring(targetOpacity, config.effectsSpring));
                if (shouldMorphRadius) {
                    radius.set(withSpring(targetRadius, config.spatialSpring));
                }
            }
        }
        onPressIn?.(e);
    };

    const handlePressOut = (e: GestureResponderEvent) => {
        isPressedRef.current = false;
        if (reducedMotion) {
            scale.set(1);
            opacity.set(1);
            if (shouldMorphRadius) {
                radius.set(restingRadius);
            }
        } else {
            scale.set(withSpring(1, config.spatialSpring));
            opacity.set(withSpring(1, config.effectsSpring));
            if (shouldMorphRadius) {
                radius.set(withSpring(restingRadius, config.spatialSpring));
            }
        }
        onPressOut?.(e);
    };

    const handlePress = (e: GestureResponderEvent) => {
        if (!disabled) {
            triggerHaptic(activeHaptic);
            onPress?.(e);
        }
    };

    return (
        <AnimatedPressableBase
            className={className}
            style={[style, animatedStyle]}
            disabled={disabled}
            onPressIn={handlePressIn}
            onPressOut={handlePressOut}
            onPress={handlePress}
            {...rest}
        >
            {children}
        </AnimatedPressableBase>
    );
}
