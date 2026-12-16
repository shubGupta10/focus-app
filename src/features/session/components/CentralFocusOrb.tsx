import { useTheme } from "@/contexts/ThemeContext";
import { useSettings } from "@/hooks/useSettings";
import Ionicons from "@expo/vector-icons/Ionicons";
import { useFocusEffect } from "expo-router";
import { useCallback, useEffect, useRef, useState } from "react";
import { Animated, Easing, Pressable, Text, Vibration, View, useWindowDimensions } from "react-native";
import Svg, { Circle, Defs, RadialGradient, Stop } from "react-native-svg";
import { getOrbBackground } from "./orb-themes";
import { useAppStore } from "@/store/useAppStore";
import { useTranslation } from "react-i18next";

interface CentralFocusOrbProps {
    isActive?: boolean;
    timeLeft?: string;
    earnedCoins?: number;
    sessionProgress?: number | null;
    minuteProgress?: number | null;
    isInfinite?: boolean;
    isStrict?: boolean;
    skipsRemaining?: number;
    theme?: 'classic' | 'solar';
    onStartPress?: () => void;
    onStopPress?: () => void;
    animationOverride?: string;
    sizeOverride?: number;
    previewOnly?: boolean;
    disabled?: boolean;
    idleLabel?: string;
    idleIcon?: keyof typeof Ionicons.glyphMap;
    idleAccessibilityLabel?: string;
}

export function CentralFocusOrb({
    isActive = false,
    timeLeft = "00:00",
    earnedCoins = 0,
    sessionProgress = null,
    minuteProgress = null,
    isInfinite = false,
    isStrict = false,
    skipsRemaining = 1,
    theme = 'solar',
    onStartPress,
    onStopPress,
    animationOverride,
    sizeOverride,
    previewOnly = false,
    disabled = false,
    idleLabel,
    idleIcon = "play",
    idleAccessibilityLabel,
}: CentralFocusOrbProps) {
    const { t } = useTranslation();
    const { colors } = useTheme();
    const { getSetting } = useSettings();
    const [orbAnimation, setOrbAnimation] = useState<string | null>(null);
    const activeAnimationKey = animationOverride || orbAnimation;
    const [rush] = useState(() => new Animated.Value(0));
    const holdIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
    const latestOnStopPress = useRef(onStopPress);
    const [showHoldHint, setShowHoldHint] = useState(false);
    const [isHolding, setIsHolding] = useState(false);
    const [holdCountdown, setHoldCountdown] = useState<number | null>(null);
    const [prevIsActive, setPrevIsActive] = useState(isActive);

    if (isActive !== prevIsActive) {
        setPrevIsActive(isActive);
        if (!isActive) {
            setIsHolding(false);
            setHoldCountdown(null);
        }
    }

    const holdToEndMs = 3000;
    const holdCountdownStepMs = 1000;

    useEffect(() => {
        latestOnStopPress.current = onStopPress;
    }, [onStopPress]);


    useFocusEffect(
        useCallback(() => {
            getSetting("equipped_orb_animation").then(val => {
                setOrbAnimation(val || "animation_solar");
            });
        }, [getSetting])
    );

    const [breathAnim] = useState(() => new Animated.Value(1));

    const colorAccent = colors.accent;
    const colorTrack = colors.border;
    const colorDotCenter = colors.text;

    const outerRadius = 156;
    const innerRadius = 126;

    useEffect(() => {
        if (!isActive || previewOnly) {
            breathAnim.setValue(1);
            return;
        }

        const animation = Animated.loop(
            Animated.sequence([
                Animated.timing(breathAnim, {
                    toValue: 1.035,
                    duration: 3000,
                    useNativeDriver: true,
                }),
                Animated.timing(breathAnim, {
                    toValue: 0.985,
                    duration: 3000,
                    useNativeDriver: true,
                }),
            ])
        );
        animation.start();

        return () => animation.stop();
    }, [breathAnim, isActive, previewOnly]);

    useEffect(() => {
        return () => {
            if (holdIntervalRef.current) {
                clearInterval(holdIntervalRef.current);
                holdIntervalRef.current = null;
            }
        };
    }, []);

    useEffect(() => {
        if (!isActive) {
            rush.stopAnimation();
            rush.setValue(0);
            if (holdIntervalRef.current) {
                clearInterval(holdIntervalRef.current);
                holdIntervalRef.current = null;
            }
        }
    }, [isActive, rush]);

    const handlePressIn = () => {
        if (!isActive) return;

        if (isStrict && skipsRemaining <= 0) {
            if (useAppStore.getState().hapticsEnabled) {
                try {
                    Vibration.vibrate([0, 30, 40, 30]);
                } catch { }
            }
            setShowHoldHint(true);
            setTimeout(() => setShowHoldHint(false), 2500);
            return;
        }

        if (useAppStore.getState().hapticsEnabled) {
            try { Vibration.vibrate(12); } catch { }
        }
        setIsHolding(true);
        setHoldCountdown(3);

        rush.stopAnimation();
        rush.setValue(0);
        Animated.timing(rush, {
            toValue: 1,
            duration: holdToEndMs,
            easing: Easing.in(Easing.ease),
            useNativeDriver: false,
        }).start();

        let remaining = 3;
        holdIntervalRef.current = setInterval(() => {
            if (remaining > 1) {
                remaining -= 1;
                setHoldCountdown(remaining);
                if (useAppStore.getState().hapticsEnabled) {
                    try { Vibration.vibrate(8); } catch { }
                }
                return;
            }

            if (holdIntervalRef.current) {
                clearInterval(holdIntervalRef.current);
                holdIntervalRef.current = null;
            }
            if (useAppStore.getState().hapticsEnabled) {
                try { Vibration.vibrate([0, 40, 60, 40]); } catch { }
            }
            setIsHolding(false);
            setHoldCountdown(null);
            latestOnStopPress.current?.();
        }, holdCountdownStepMs);
    };

    const handlePressOut = () => {
        if (!isActive) return;

        setIsHolding(false);
        setHoldCountdown(null);
        if (holdIntervalRef.current) {
            clearInterval(holdIntervalRef.current);
            holdIntervalRef.current = null;
        }

        Animated.timing(rush, {
            toValue: 0,
            duration: 450,
            easing: Easing.out(Easing.ease),
            useNativeDriver: false,
        }).start();
    };

    const { width, height } = useWindowDimensions();
    const isSmallDevice = width < 380 || height < 740;
    const scale = sizeOverride
        ? sizeOverride / 340
        : isSmallDevice
            ? Math.min(0.82, Math.max(0.72, (width - 48) / 340))
            : 1;
    const containerSize = sizeOverride ?? Math.round(340 * scale);

    const themeKey = (activeAnimationKey || "").replace("animation_", "");
    const rushRotate = rush.interpolate({
        inputRange: [0, 1],
        outputRange: ["0deg", "150deg"],
    });
    const rushScale = rush.interpolate({
        inputRange: [0, 1],
        outputRange: [1, 1.06],
    });

    return (
        <View style={{ width: containerSize, height: containerSize }} className="items-center justify-center">
            <View style={{ width: 340, height: 340, transform: [{ scale }] }} className="items-center justify-center">

                <View className="absolute inset-0 items-center justify-center pointer-events-none">
                    {activeAnimationKey && (() => {
                        const OrbBg = getOrbBackground(themeKey);
                        const orb = (
                            <OrbBg
                                isActive={isActive}
                                colorAccent={colorAccent}
                                colorTrack={colorTrack}
                                colorDotCenter={colorDotCenter}
                                outerRadius={outerRadius}
                                innerRadius={innerRadius}
                                sessionProgress={sessionProgress}
                                minuteProgress={minuteProgress}
                                holdProgress={rush}
                            />
                        );
                        if (themeKey === "tide") return orb;
                        return (
                            <Animated.View
                                style={{ transform: [{ rotate: rushRotate }, { scale: rushScale }] }}
                            >
                                {orb}
                            </Animated.View>
                        );
                    })()}
                </View>

                {!previewOnly && isActive ? (
                    <View className="absolute inset-0 items-center justify-center">
                        {!isHolding && (
                            <View className="absolute inset-0 items-center justify-center pointer-events-none">
                                <Svg width="340" height="340" viewBox="0 0 340 340">
                                    <Defs>
                                        <RadialGradient
                                            id="orbTextScrim"
                                            cx="170"
                                            cy="170"
                                            r="118"
                                            gradientUnits="userSpaceOnUse"
                                        >
                                            <Stop offset="0" stopColor={colors.background} stopOpacity="0.92" />
                                            <Stop offset="0.6" stopColor={colors.background} stopOpacity="0.8" />
                                            <Stop offset="1" stopColor={colors.background} stopOpacity="0" />
                                        </RadialGradient>
                                    </Defs>
                                    <Circle cx="170" cy="170" r="118" fill="url(#orbTextScrim)" />
                                </Svg>
                            </View>
                        )}
                        <Animated.View
                            style={{
                                transform: [{ scale: breathAnim }],
                            }}
                        >
                            <Pressable
                                onPress={() => {
                                    setShowHoldHint(true);
                                    setTimeout(() => setShowHoldHint(false), 2200);
                                }}
                                onPressIn={handlePressIn}
                                onPressOut={handlePressOut}
                                className="w-48 h-48 rounded-full items-center justify-center"
                                style={{
                                    backgroundColor: isHolding ? colors.accent : "transparent",
                                    borderWidth: isHolding ? 1.5 : 0,
                                    borderColor: colors.border,
                                    shadowColor: isHolding ? colors.accent : "#000",
                                    shadowOffset: { width: 0, height: 8 },
                                    shadowOpacity: isHolding ? 0.4 : 0,
                                    shadowRadius: 24,
                                    elevation: isHolding ? 4 : 0,
                                }}
                                accessibilityRole="button"
                                accessibilityLabel={t("home.orb.activeLabel", { timeLeft })}
                            >
                                <View className="w-full px-7 items-center justify-center h-5 mb-1.5">
                                    <Text
                                        style={{
                                            color: isStrict && skipsRemaining <= 0
                                                ? colors.warning
                                                : isHolding
                                                    ? colors.accentForeground
                                                    : colors.accent,
                                        }}
                                        className="w-full font-black text-[11px] tracking-wider uppercase text-center"
                                        numberOfLines={1}
                                        adjustsFontSizeToFit
                                        minimumFontScale={0.65}
                                    >
                                        {isHolding
                                            ? t("home.orb.closingIn", { seconds: holdCountdown ?? 3 })
                                            : showHoldHint
                                                ? isStrict
                                                    ? skipsRemaining <= 0
                                                        ? t("home.orb.noSkipsLeft")
                                                        : t("home.orb.holdToSkip")
                                                    : t("home.orb.holdToEnd")
                                                : ""}
                                    </Text>
                                </View>

                                <Text
                                    style={{
                                        color: isHolding ? colors.accentForeground : colors.text,
                                    }}
                                    className="font-black text-5xl tracking-tighter tabular-nums text-center"
                                    adjustsFontSizeToFit
                                    minimumFontScale={0.75}
                                    numberOfLines={1}
                                >
                                    {timeLeft}
                                </Text>

                                <Text
                                    style={{
                                        color: isHolding ? colors.accentForeground : colors.textSecondary,
                                        opacity: isHolding ? 0.8 : 1,
                                    }}
                                    className="w-full px-7 text-xs font-bold tracking-widest uppercase mt-2 text-center"
                                    numberOfLines={1}
                                    adjustsFontSizeToFit
                                    minimumFontScale={0.75}
                                >
                                    {isInfinite ? t("home.orb.active") : t("home.orb.remaining")}
                                </Text>
                            </Pressable>
                        </Animated.View>
                    </View>
                ) : (
                    <Pressable
                        disabled={disabled}
                        onPress={() => {
                            if (disabled) return;
                            if (useAppStore.getState().hapticsEnabled) {
                                try { Vibration.vibrate(12); } catch { }
                            }
                            onStartPress?.();
                        }}
                        className="w-48 h-48 rounded-full items-center justify-center active:opacity-85"
                        style={{
                            backgroundColor: colorAccent,
                            shadowColor: colorAccent,
                            shadowOffset: { width: 0, height: 8 },
                            shadowOpacity: 0.4,
                            shadowRadius: 24,
                            elevation: 4,
                            borderWidth: 1.5,
                            borderColor: colors.border,
                        }}
                        accessibilityRole="button"
                        accessibilityLabel={idleAccessibilityLabel ?? t("home.orb.startLabel")}
                        accessibilityHint={t("home.orb.startHint")}
                    >
                        <View className="w-40 h-40 rounded-full items-center justify-center px-4">
                            <Ionicons
                                name={idleIcon}
                                size={36}
                                color={colors.accentForeground}
                                style={idleIcon === "play" ? { marginLeft: 4 } : undefined}
                            />
                            {!previewOnly && (
                                <Text
                                    className="font-extrabold text-[11px] tracking-widest uppercase text-center mt-2"
                                    style={{ color: colors.accentForeground }}
                                    numberOfLines={1}
                                    adjustsFontSizeToFit
                                    minimumFontScale={0.75}
                                >
                                    {idleLabel ?? t("home.orb.startShort", { defaultValue: "Start Focus" })}
                                </Text>
                            )}
                        </View>
                    </Pressable>
                )}
            </View>
        </View>
    );
}
