import { useEffect, useMemo, useState } from "react";
import { Animated, Easing, View } from "react-native";
import Svg, { Circle, Path } from "react-native-svg";
import { OrbBackgroundProps } from "./OrbBackgroundProps";

const CENTER = 170;
const RING_RADIUS = 156;
const COUNT = 24;
const BASE_LIT_FRACTION = 0.35;

const FLAME = "M 0 -12 C 6 -4 6 6 0 11 C -6 6 -6 -4 0 -12 Z";

export function DiyaRingBackground({
    isActive,
    colorAccent,
    sessionProgress,
    minuteProgress,
}: OrbBackgroundProps) {
    const [flicker] = useState(() => new Animated.Value(0));

    useEffect(() => {
        if (!isActive) {
            flicker.setValue(0);
            return;
        }

        const loop = Animated.loop(
            Animated.sequence([
                Animated.timing(flicker, {
                    toValue: 1,
                    duration: 900,
                    easing: Easing.inOut(Easing.ease),
                    useNativeDriver: true,
                }),
                Animated.timing(flicker, {
                    toValue: 0,
                    duration: 1100,
                    easing: Easing.inOut(Easing.ease),
                    useNativeDriver: true,
                }),
            ])
        );

        loop.start();
        return () => loop.stop();
    }, [flicker, isActive]);

    const flickerOpacity = flicker.interpolate({ inputRange: [0, 1], outputRange: [0.82, 1] });

    const positions = useMemo(
        () =>
            Array.from({ length: COUNT }).map((_, i) => {
                const deg = (i / COUNT) * 360;
                const rad = (deg - 90) * (Math.PI / 180);
                return {
                    x: CENTER + RING_RADIUS * Math.cos(rad),
                    y: CENTER + RING_RADIUS * Math.sin(rad),
                    rotate: deg,
                };
            }),
        []
    );

    const isPreview = minuteProgress === null || minuteProgress === undefined;
    const elapsed = isPreview ? 0.6 : Math.max(0, Math.min(1, 1 - (sessionProgress ?? 0)));
    const litFraction =
        BASE_LIT_FRACTION + (1 - BASE_LIT_FRACTION) * Math.pow(elapsed, 0.8);
    const lit = Math.min(COUNT, Math.round(litFraction * COUNT));

    return (
        <View style={{ width: 340, height: 340 }}>
            <Svg width="340" height="340" viewBox="0 0 340 340">
                <Circle
                    cx={CENTER}
                    cy={CENTER}
                    r={RING_RADIUS}
                    stroke={colorAccent}
                    strokeWidth={1}
                    fill="none"
                    opacity={0.18}
                />
                {positions.map((p, i) =>
                    i >= lit ? (
                        <Circle
                            key={`unlit-${i}`}
                            cx={p.x}
                            cy={p.y}
                            r={3.2}
                            stroke={colorAccent}
                            strokeWidth={1.2}
                            fill="none"
                            opacity={0.28}
                        />
                    ) : null
                )}
            </Svg>

            <Animated.View
                style={{ position: "absolute", width: 340, height: 340, opacity: flickerOpacity }}
            >
                <Svg width="340" height="340" viewBox="0 0 340 340">
                    {positions.map((p, i) =>
                        i < lit ? (
                            <Circle
                                key={`bowl-${i}`}
                                cx={p.x}
                                cy={p.y}
                                r={13}
                                fill={colorAccent}
                                opacity={0.16}
                            />
                        ) : null
                    )}
                    {positions.map((p, i) =>
                        i < lit ? (
                            <Path
                                key={`flame-${i}`}
                                d={FLAME}
                                fill={colorAccent}
                                opacity={0.95}
                                transform={`translate(${p.x.toFixed(1)} ${p.y.toFixed(1)}) rotate(${p.rotate.toFixed(1)})`}
                            />
                        ) : null
                    )}
                </Svg>
            </Animated.View>
        </View>
    );
}
