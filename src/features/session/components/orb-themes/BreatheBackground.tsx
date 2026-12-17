import { useEffect, useState } from "react";
import { Animated, Easing, View } from "react-native";
import Svg, { Circle } from "react-native-svg";
import { OrbBackgroundProps } from "./OrbBackgroundProps";

const CENTER = 170;
const BREATH_RING_RADIUS = 96;
const INNER_RING_RADIUS = 78;
const BREATH_DURATION = 4000;

export function BreatheBackground({
    isActive,
    colorAccent,
    colorTrack,
    outerRadius,
    sessionProgress,
    minuteProgress,
}: OrbBackgroundProps) {
    const [breath] = useState(() => new Animated.Value(0));

    useEffect(() => {
        if (!isActive) {
            breath.setValue(0);
            return;
        }

        const loop = Animated.loop(
            Animated.sequence([
                Animated.timing(breath, {
                    toValue: 1,
                    duration: BREATH_DURATION,
                    easing: Easing.inOut(Easing.ease),
                    useNativeDriver: true,
                }),
                Animated.timing(breath, {
                    toValue: 0,
                    duration: BREATH_DURATION,
                    easing: Easing.inOut(Easing.ease),
                    useNativeDriver: true,
                }),
            ])
        );

        loop.start();
        return () => loop.stop();
    }, [breath, isActive]);

    const scale = breath.interpolate({
        inputRange: [0, 1],
        outputRange: [0.9, 1.08],
    });

    const isPreview = minuteProgress === null || minuteProgress === undefined;
    const elapsed = isPreview ? 0.75 : Math.max(0, Math.min(1, 1 - (sessionProgress ?? 0)));

    const radius = outerRadius;
    const circumference = 2 * Math.PI * radius;
    const offset = circumference * (1 - elapsed);

    return (
        <View style={{ width: 340, height: 340 }}>
            <Animated.View
                style={{ position: "absolute", width: 340, height: 340, transform: [{ scale }] }}
            >
                <Svg width="340" height="340" viewBox="0 0 340 340">
                    <Circle
                        cx={CENTER}
                        cy={CENTER}
                        r={104}
                        stroke={colorAccent}
                        strokeWidth={1}
                        fill="none"
                        opacity={0.14}
                    />
                    <Circle
                        cx={CENTER}
                        cy={CENTER}
                        r={BREATH_RING_RADIUS}
                        stroke={colorAccent}
                        strokeWidth={16}
                        fill="none"
                        opacity={0.07}
                    />
                    <Circle
                        cx={CENTER}
                        cy={CENTER}
                        r={BREATH_RING_RADIUS}
                        stroke={colorAccent}
                        strokeWidth={7}
                        fill="none"
                        opacity={0.12}
                    />
                    <Circle
                        cx={CENTER}
                        cy={CENTER}
                        r={BREATH_RING_RADIUS}
                        stroke={colorAccent}
                        strokeWidth={2.4}
                        fill="none"
                        opacity={0.32}
                    />
                    <Circle
                        cx={CENTER}
                        cy={CENTER}
                        r={INNER_RING_RADIUS}
                        stroke={colorAccent}
                        strokeWidth={1.2}
                        fill="none"
                        opacity={0.5}
                    />
                </Svg>
            </Animated.View>

            <Svg width="340" height="340" viewBox="0 0 340 340">
                <Circle
                    cx={CENTER}
                    cy={CENTER}
                    r={radius}
                    stroke={colorTrack}
                    strokeWidth={1.2}
                    fill="none"
                    opacity={0.16}
                />
                {elapsed > 0 && (
                    <Circle
                        cx={CENTER}
                        cy={CENTER}
                        r={radius}
                        stroke={colorAccent}
                        strokeWidth={2.4}
                        fill="none"
                        strokeDasharray={circumference}
                        strokeDashoffset={offset}
                        strokeLinecap="round"
                        transform="rotate(-90 170 170)"
                    />
                )}
            </Svg>
        </View>
    );
}
