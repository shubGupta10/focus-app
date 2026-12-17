import { useEffect, useMemo, useState } from "react";
import { Animated, Easing, View } from "react-native";
import Svg, { Circle, G, Path } from "react-native-svg";
import { OrbBackgroundProps } from "./OrbBackgroundProps";

const CENTER = 170;
const RING_RADIUS = 152;
const MOON_RADIUS = 14;
const COUNT = 8;

const FRACTIONS = [0.25, 0.55, 0.85, 1, 0.85, 0.55, 0.25, 0.08];

function moonPath(cx: number, cy: number, radius: number, fraction: number, side: number) {
    const terminator = radius * Math.abs(2 * fraction - 1);
    const r = radius.toFixed(1);
    const a = terminator.toFixed(2);
    if (side > 0) {
        const inner = fraction > 0.5 ? 0 : 1;
        return `M ${cx} ${cy - radius} A ${r} ${r} 0 0 1 ${cx} ${cy + radius} A ${a} ${r} 0 0 ${inner} ${cx} ${cy - radius} Z`;
    }
    const inner = fraction > 0.5 ? 1 : 0;
    return `M ${cx} ${cy - radius} A ${r} ${r} 0 0 0 ${cx} ${cy + radius} A ${a} ${r} 0 0 ${inner} ${cx} ${cy - radius} Z`;
}

export function MoonPhasesBackground({
    isActive,
    colorAccent,
    sessionProgress,
    minuteProgress,
}: OrbBackgroundProps) {
    const [spin] = useState(() => new Animated.Value(0));

    useEffect(() => {
        if (!isActive) {
            spin.setValue(0);
            return;
        }
        const loop = Animated.loop(
            Animated.timing(spin, {
                toValue: 1,
                duration: 300000,
                easing: Easing.linear,
                useNativeDriver: true,
            })
        );
        loop.start();
        return () => loop.stop();
    }, [spin, isActive]);

    const rotation = spin.interpolate({ inputRange: [0, 1], outputRange: ["0deg", "360deg"] });

    const positions = useMemo(
        () =>
            Array.from({ length: COUNT }).map((_, i) => {
                const deg = (i / COUNT) * 360;
                const rad = (deg - 90) * (Math.PI / 180);
                return {
                    x: CENTER + RING_RADIUS * Math.cos(rad),
                    y: CENTER + RING_RADIUS * Math.sin(rad),
                };
            }),
        []
    );

    const isPreview = minuteProgress === null || minuteProgress === undefined;
    const elapsed = isPreview ? 0.6 : Math.max(0, Math.min(1, 1 - (sessionProgress ?? 0)));
    const litCount = Math.round(elapsed * COUNT);

    return (
        <View style={{ width: 340, height: 340 }}>
            <Animated.View
                style={{ position: "absolute", width: 340, height: 340, transform: [{ rotate: rotation }] }}
            >
                <Svg width="340" height="340" viewBox="0 0 340 340">
                    {positions.map((p, i) => {
                        const completed = i < litCount;
                        const side = i < COUNT / 2 ? 1 : -1;
                        return (
                            <G key={`moon-${i}`}>
                                <Circle
                                    cx={p.x}
                                    cy={p.y}
                                    r={MOON_RADIUS}
                                    fill={colorAccent}
                                    opacity={0.1}
                                />
                                <Path
                                    d={moonPath(p.x, p.y, MOON_RADIUS, FRACTIONS[i], side)}
                                    fill={colorAccent}
                                    opacity={completed ? 0.85 : 0.28}
                                />
                            </G>
                        );
                    })}
                </Svg>
            </Animated.View>
        </View>
    );
}
