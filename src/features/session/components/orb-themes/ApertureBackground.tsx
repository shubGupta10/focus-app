import { useEffect, useMemo, useState } from "react";
import { Animated, Easing, View } from "react-native";
import Svg, { Polygon } from "react-native-svg";
import { OrbBackgroundProps } from "./OrbBackgroundProps";

const CENTER = 170;
const OUTER_RADIUS = 156;
const BLADES = 8;
const STEP = 360 / BLADES;

function polar(radius: number, deg: number) {
    const rad = (deg - 90) * (Math.PI / 180);
    return { x: CENTER + radius * Math.cos(rad), y: CENTER + radius * Math.sin(rad) };
}

function toPoints(points: { x: number; y: number }[]) {
    return points.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(" ");
}

export function ApertureBackground({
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
                duration: 90000,
                easing: Easing.linear,
                useNativeDriver: true,
            })
        );
        loop.start();
        return () => loop.stop();
    }, [spin, isActive]);

    const rotation = spin.interpolate({ inputRange: [0, 1], outputRange: ["0deg", "360deg"] });

    const isPreview = minuteProgress === null || minuteProgress === undefined;
    const elapsed = isPreview ? 0.55 : Math.max(0, Math.min(1, 1 - (sessionProgress ?? 0)));
    const openingRadius = 26 + elapsed * 72;

    const blades = useMemo(() => {
        return Array.from({ length: BLADES }).map((_, i) => {
            const a0 = i * STEP;
            const points = [
                polar(openingRadius, a0 + STEP * 0.12),
                polar(OUTER_RADIUS, a0),
                polar(OUTER_RADIUS, a0 + STEP * 0.88),
                polar(openingRadius, a0 + STEP),
            ];
            return toPoints(points);
        });
    }, [openingRadius]);

    const openingPolygon = useMemo(
        () => toPoints(Array.from({ length: BLADES }).map((_, i) => polar(openingRadius, i * STEP))),
        [openingRadius]
    );

    return (
        <View style={{ width: 340, height: 340 }}>
            <Animated.View
                style={{ position: "absolute", width: 340, height: 340, transform: [{ rotate: rotation }] }}
            >
                <Svg width="340" height="340" viewBox="0 0 340 340">
                    {blades.map((points, i) => (
                        <Polygon
                            key={`blade-${i}`}
                            points={points}
                            fill={colorAccent}
                            fillOpacity={0.05}
                            stroke={colorAccent}
                            strokeWidth={1.2}
                            strokeOpacity={0.28}
                        />
                    ))}
                    <Polygon
                        points={openingPolygon}
                        fill="none"
                        stroke={colorAccent}
                        strokeWidth={1.2}
                        strokeOpacity={0.4}
                    />
                </Svg>
            </Animated.View>
        </View>
    );
}
