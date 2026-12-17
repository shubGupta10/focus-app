import { useEffect, useState } from "react";
import { Animated, Easing, View } from "react-native";
import Svg, { Ellipse } from "react-native-svg";
import { OrbBackgroundProps } from "./OrbBackgroundProps";

const CENTER = 170;

const RINGS = [
    { rx: 152, ry: 92, width: 5, opacity: 0.2 },
    { rx: 140, ry: 84, width: 3, opacity: 0.16 },
    { rx: 128, ry: 77, width: 2.2, opacity: 0.13 },
    { rx: 113, ry: 68, width: 1.6, opacity: 0.1 },
];

export function SaturnRingsBackground({ isActive, colorAccent }: OrbBackgroundProps) {
    const [tilt] = useState(() => new Animated.Value(0));
    const [pulse] = useState(() => new Animated.Value(0));

    useEffect(() => {
        if (!isActive) {
            tilt.setValue(0);
            pulse.setValue(0);
            return;
        }

        const tiltLoop = Animated.loop(
            Animated.sequence([
                Animated.timing(tilt, {
                    toValue: 1,
                    duration: 9000,
                    easing: Easing.inOut(Easing.ease),
                    useNativeDriver: true,
                }),
                Animated.timing(tilt, {
                    toValue: 0,
                    duration: 9000,
                    easing: Easing.inOut(Easing.ease),
                    useNativeDriver: true,
                }),
            ])
        );

        const pulseLoop = Animated.loop(
            Animated.sequence([
                Animated.timing(pulse, {
                    toValue: 1,
                    duration: 7000,
                    easing: Easing.inOut(Easing.ease),
                    useNativeDriver: true,
                }),
                Animated.timing(pulse, {
                    toValue: 0,
                    duration: 7000,
                    easing: Easing.inOut(Easing.ease),
                    useNativeDriver: true,
                }),
            ])
        );

        tiltLoop.start();
        pulseLoop.start();

        return () => {
            tiltLoop.stop();
            pulseLoop.stop();
        };
    }, [tilt, pulse, isActive]);

    const rotation = tilt.interpolate({
        inputRange: [0, 1],
        outputRange: ["-26deg", "-8deg"],
    });
    const glowOpacity = pulse.interpolate({
        inputRange: [0, 1],
        outputRange: [0.82, 1],
    });

    return (
        <View style={{ width: 340, height: 340 }}>
            <Animated.View
                style={{
                    position: "absolute",
                    width: 340,
                    height: 340,
                    opacity: glowOpacity,
                }}
            >
                <Animated.View
                    style={{ width: 340, height: 340, transform: [{ rotate: rotation }] }}
                >
                    <Svg width="340" height="340" viewBox="0 0 340 340">
                        {RINGS.map((ring, i) => (
                            <Ellipse
                                key={`ring-${i}`}
                                cx={CENTER}
                                cy={CENTER}
                                rx={ring.rx}
                                ry={ring.ry}
                                stroke={colorAccent}
                                strokeWidth={ring.width}
                                fill="none"
                                opacity={ring.opacity}
                            />
                        ))}
                        <Ellipse
                            cx={CENTER}
                            cy={CENTER}
                            rx={RINGS[0].rx}
                            ry={RINGS[0].ry}
                            stroke="#ffffff"
                            strokeWidth={1}
                            fill="none"
                            opacity={0.18}
                        />
                    </Svg>
                </Animated.View>
            </Animated.View>
        </View>
    );
}
