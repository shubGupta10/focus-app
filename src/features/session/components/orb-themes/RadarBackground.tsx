import { useEffect, useState } from "react";
import { Animated, Easing, View } from "react-native";
import Svg, { Circle, Line, Path } from "react-native-svg";
import { OrbBackgroundProps } from "./OrbBackgroundProps";

const CENTER = 170;
const MAX_RADIUS = 156;

const SCOPE_RINGS = [40, 78, 116, 156];

const BLIPS = [
    { radius: 60, angle: 40, size: 3 },
    { radius: 100, angle: 120, size: 2.5 },
    { radius: 130, angle: 210, size: 3.2 },
    { radius: 85, angle: 300, size: 2 },
    { radius: 140, angle: 20, size: 2.4 },
];

function polar(radius: number, deg: number) {
    const rad = (deg - 90) * (Math.PI / 180);
    return { x: CENTER + radius * Math.cos(rad), y: CENTER + radius * Math.sin(rad) };
}

function wedgePath(radius: number, startDeg: number, endDeg: number) {
    const s = polar(radius, startDeg);
    const e = polar(radius, endDeg);
    const large = endDeg - startDeg > 180 ? 1 : 0;
    return `M ${CENTER} ${CENTER} L ${s.x.toFixed(1)} ${s.y.toFixed(1)} A ${radius} ${radius} 0 ${large} 1 ${e.x.toFixed(1)} ${e.y.toFixed(1)} Z`;
}

export function RadarBackground({ isActive, colorAccent }: OrbBackgroundProps) {
    const [sweep] = useState(() => new Animated.Value(0));
    const [pulse] = useState(() => new Animated.Value(0));

    useEffect(() => {
        if (!isActive) {
            sweep.setValue(0);
            pulse.setValue(0);
            return;
        }

        const sweepLoop = Animated.loop(
            Animated.timing(sweep, {
                toValue: 1,
                duration: 8000,
                easing: Easing.linear,
                useNativeDriver: true,
            })
        );

        const pulseLoop = Animated.loop(
            Animated.sequence([
                Animated.timing(pulse, {
                    toValue: 1,
                    duration: 1200,
                    easing: Easing.inOut(Easing.ease),
                    useNativeDriver: true,
                }),
                Animated.timing(pulse, {
                    toValue: 0,
                    duration: 1200,
                    easing: Easing.inOut(Easing.ease),
                    useNativeDriver: true,
                }),
            ])
        );

        sweepLoop.start();
        pulseLoop.start();

        return () => {
            sweepLoop.stop();
            pulseLoop.stop();
        };
    }, [sweep, pulse, isActive]);

    const rotation = sweep.interpolate({ inputRange: [0, 1], outputRange: ["0deg", "360deg"] });
    const blipOpacity = pulse.interpolate({ inputRange: [0, 1], outputRange: [0.25, 0.85] });

    return (
        <View style={{ width: 340, height: 340 }}>
            <Svg width="340" height="340" viewBox="0 0 340 340">
                {SCOPE_RINGS.map((radius, i) => (
                    <Circle
                        key={`ring-${i}`}
                        cx={CENTER}
                        cy={CENTER}
                        r={radius}
                        stroke={colorAccent}
                        strokeWidth={1}
                        fill="none"
                        opacity={0.14}
                    />
                ))}
                <Line
                    x1={CENTER - MAX_RADIUS}
                    y1={CENTER}
                    x2={CENTER + MAX_RADIUS}
                    y2={CENTER}
                    stroke={colorAccent}
                    strokeWidth={1}
                    opacity={0.1}
                />
                <Line
                    x1={CENTER}
                    y1={CENTER - MAX_RADIUS}
                    x2={CENTER}
                    y2={CENTER + MAX_RADIUS}
                    stroke={colorAccent}
                    strokeWidth={1}
                    opacity={0.1}
                />
            </Svg>

            <Animated.View
                style={{ position: "absolute", width: 340, height: 340, transform: [{ rotate: rotation }] }}
            >
                <Svg width="340" height="340" viewBox="0 0 340 340">
                    <Path d={wedgePath(MAX_RADIUS, 0, 48)} fill={colorAccent} opacity={0.08} />
                    <Path d={wedgePath(MAX_RADIUS, 0, 22)} fill={colorAccent} opacity={0.2} />
                </Svg>
            </Animated.View>

            <Animated.View
                style={{ position: "absolute", width: 340, height: 340, opacity: blipOpacity }}
            >
                <Svg width="340" height="340" viewBox="0 0 340 340">
                    {BLIPS.map((blip, i) => {
                        const p = polar(blip.radius, blip.angle);
                        return (
                            <Circle
                                key={`blip-${i}`}
                                cx={p.x}
                                cy={p.y}
                                r={blip.size}
                                fill={colorAccent}
                                opacity={0.8}
                            />
                        );
                    })}
                </Svg>
            </Animated.View>

            <Svg width="340" height="340" viewBox="0 0 340 340">
                <Circle cx={CENTER} cy={CENTER} r={3} fill={colorAccent} opacity={0.8} />
            </Svg>
        </View>
    );
}
