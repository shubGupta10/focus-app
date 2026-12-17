import { useEffect, useMemo, useState } from "react";
import { Animated, Easing, View } from "react-native";
import Svg, { Circle } from "react-native-svg";
import { OrbBackgroundProps } from "./OrbBackgroundProps";

const CENTER = 170;
const ORBIT_RADIUS = 156;

interface TailDot {
    x: number;
    y: number;
    radius: number;
    opacity: number;
}

function polar(radius: number, deg: number) {
    const rad = (deg - 90) * (Math.PI / 180);
    return { x: CENTER + radius * Math.cos(rad), y: CENTER + radius * Math.sin(rad) };
}

function buildTail(
    baseAngle: number,
    radius: number,
    count: number,
    maxRadius: number,
    maxOpacity: number,
    spread: number,
    direction: number
): TailDot[] {
    const dots: TailDot[] = [];
    for (let k = 0; k < count; k++) {
        const t = count > 1 ? k / (count - 1) : 0;
        const angle = baseAngle + direction * spread * Math.pow(t, 1.35);
        const point = polar(radius, angle);
        const falloff = 1 - t;
        dots.push({
            x: point.x,
            y: point.y,
            radius: Math.max(0.5, maxRadius * Math.pow(falloff, 1.5)),
            opacity: maxOpacity * Math.pow(falloff, 1.9),
        });
    }
    return dots;
}

export function CometTrailBackground({
    isActive,
    colorAccent,
    colorDotCenter,
}: OrbBackgroundProps) {
    const primaryTail = useMemo(
        () => buildTail(0, ORBIT_RADIUS, 26, 4.2, 0.8, 58, -1),
        []
    );
    const secondaryTail = useMemo(
        () => buildTail(180, ORBIT_RADIUS - 12, 16, 2.4, 0.42, 40, 1),
        []
    );

    const [spin] = useState(() => new Animated.Value(0));

    useEffect(() => {
        if (!isActive) {
            spin.setValue(0);
            return;
        }

        const loop = Animated.loop(
            Animated.timing(spin, {
                toValue: 1,
                duration: 26000,
                easing: Easing.linear,
                useNativeDriver: true,
            })
        );

        loop.start();
        return () => loop.stop();
    }, [spin, isActive]);

    const primaryRotation = spin.interpolate({
        inputRange: [0, 1],
        outputRange: ["0deg", "360deg"],
    });
    const secondaryRotation = spin.interpolate({
        inputRange: [0, 1],
        outputRange: ["0deg", "-360deg"],
    });

    const primaryHead = primaryTail[0];
    const secondaryHead = secondaryTail[0];

    return (
        <View style={{ width: 340, height: 340 }}>
            <Svg width="340" height="340" viewBox="0 0 340 340">
                <Circle
                    cx={CENTER}
                    cy={CENTER}
                    r={ORBIT_RADIUS}
                    stroke={colorAccent}
                    strokeWidth={1}
                    fill="none"
                    opacity={0.1}
                />
                <Circle
                    cx={CENTER}
                    cy={CENTER}
                    r={ORBIT_RADIUS - 12}
                    stroke={colorAccent}
                    strokeWidth={0.8}
                    fill="none"
                    opacity={0.06}
                />
            </Svg>

            <Animated.View
                style={{
                    position: "absolute",
                    width: 340,
                    height: 340,
                    transform: [{ rotate: primaryRotation }],
                }}
            >
                <Svg width="340" height="340" viewBox="0 0 340 340">
                    {primaryTail.map((dot, i) => (
                        <Circle
                            key={`p-${i}`}
                            cx={dot.x}
                            cy={dot.y}
                            r={dot.radius}
                            fill={colorAccent}
                            opacity={dot.opacity}
                        />
                    ))}
                    <Circle
                        cx={primaryHead.x}
                        cy={primaryHead.y}
                        r={14}
                        fill={colorAccent}
                        opacity={0.08}
                    />
                    <Circle
                        cx={primaryHead.x}
                        cy={primaryHead.y}
                        r={9}
                        fill={colorAccent}
                        opacity={0.16}
                    />
                    <Circle
                        cx={primaryHead.x}
                        cy={primaryHead.y}
                        r={2.2}
                        fill={colorDotCenter}
                        opacity={0.95}
                    />
                </Svg>
            </Animated.View>

            <Animated.View
                style={{
                    position: "absolute",
                    width: 340,
                    height: 340,
                    transform: [{ rotate: secondaryRotation }],
                }}
            >
                <Svg width="340" height="340" viewBox="0 0 340 340">
                    {secondaryTail.map((dot, i) => (
                        <Circle
                            key={`s-${i}`}
                            cx={dot.x}
                            cy={dot.y}
                            r={dot.radius}
                            fill={colorAccent}
                            opacity={dot.opacity}
                        />
                    ))}
                    <Circle
                        cx={secondaryHead.x}
                        cy={secondaryHead.y}
                        r={7}
                        fill={colorAccent}
                        opacity={0.12}
                    />
                    <Circle
                        cx={secondaryHead.x}
                        cy={secondaryHead.y}
                        r={1.4}
                        fill={colorDotCenter}
                        opacity={0.55}
                    />
                </Svg>
            </Animated.View>
        </View>
    );
}
