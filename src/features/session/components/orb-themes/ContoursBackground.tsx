import { useEffect, useState } from "react";
import { Animated, Easing, View } from "react-native";
import Svg, { Path } from "react-native-svg";
import { OrbBackgroundProps } from "./OrbBackgroundProps";

const CENTER = 170;
const LOOPS = 8;

function contourPath(baseRadius: number, amplitude: number, waves: number, phase: number) {
    const points: { x: number; y: number }[] = [];
    const steps = 90;
    for (let s = 0; s < steps; s++) {
        const t = (s / steps) * Math.PI * 2;
        const r =
            baseRadius +
            amplitude * Math.sin(waves * t + phase) +
            amplitude * 0.5 * Math.sin((waves + 2) * t + phase * 1.7);
        points.push({ x: CENTER + r * Math.cos(t), y: CENTER + r * Math.sin(t) });
    }
    return "M " + points.map((p) => `${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(" L ") + " Z";
}

const CONTOURS = Array.from({ length: LOOPS }).map((_, i) => ({
    d: contourPath(46 + i * 14, 3 + i * 1.1, 3 + (i % 4), i * 0.7),
    opacity: 0.14 + i * 0.02,
}));

export function ContoursBackground({ isActive, colorAccent }: OrbBackgroundProps) {
    const [spin] = useState(() => new Animated.Value(0));
    const [breath] = useState(() => new Animated.Value(0));

    useEffect(() => {
        if (!isActive) {
            spin.setValue(0);
            breath.setValue(0);
            return;
        }

        const spinLoop = Animated.loop(
            Animated.timing(spin, {
                toValue: 1,
                duration: 220000,
                easing: Easing.linear,
                useNativeDriver: true,
            })
        );

        const breathLoop = Animated.loop(
            Animated.sequence([
                Animated.timing(breath, {
                    toValue: 1,
                    duration: 9000,
                    easing: Easing.inOut(Easing.ease),
                    useNativeDriver: true,
                }),
                Animated.timing(breath, {
                    toValue: 0,
                    duration: 9000,
                    easing: Easing.inOut(Easing.ease),
                    useNativeDriver: true,
                }),
            ])
        );

        spinLoop.start();
        breathLoop.start();

        return () => {
            spinLoop.stop();
            breathLoop.stop();
        };
    }, [spin, breath, isActive]);

    const rotation = spin.interpolate({ inputRange: [0, 1], outputRange: ["0deg", "360deg"] });
    const scale = breath.interpolate({ inputRange: [0, 1], outputRange: [0.98, 1.03] });

    return (
        <View style={{ width: 340, height: 340 }}>
            <Animated.View
                style={{
                    position: "absolute",
                    width: 340,
                    height: 340,
                    transform: [{ rotate: rotation }, { scale }],
                }}
            >
                <Svg width="340" height="340" viewBox="0 0 340 340">
                    {CONTOURS.map((contour, i) => (
                        <Path
                            key={`contour-${i}`}
                            d={contour.d}
                            stroke={colorAccent}
                            strokeWidth={1.2}
                            fill="none"
                            opacity={contour.opacity}
                        />
                    ))}
                </Svg>
            </Animated.View>
        </View>
    );
}
