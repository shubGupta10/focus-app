import { useEffect, useState } from "react";
import { Animated, Easing, View } from "react-native";
import Svg, { Ellipse } from "react-native-svg";
import { OrbBackgroundProps } from "./OrbBackgroundProps";

const CENTER = 170;

export function GyroscopeBackground({ isActive, colorAccent }: OrbBackgroundProps) {
    const [spinA] = useState(() => new Animated.Value(0));
    const [spinB] = useState(() => new Animated.Value(0));
    const [spinC] = useState(() => new Animated.Value(0));
    const [tumble] = useState(() => new Animated.Value(0));

    useEffect(() => {
        if (!isActive) {
            spinA.setValue(0);
            spinB.setValue(0);
            spinC.setValue(0);
            tumble.setValue(0);
            return;
        }

        const loops = [
            Animated.loop(
                Animated.timing(spinA, {
                    toValue: 1,
                    duration: 38000,
                    easing: Easing.linear,
                    useNativeDriver: true,
                })
            ),
            Animated.loop(
                Animated.timing(spinB, {
                    toValue: 1,
                    duration: 26000,
                    easing: Easing.linear,
                    useNativeDriver: true,
                })
            ),
            Animated.loop(
                Animated.timing(spinC, {
                    toValue: 1,
                    duration: 32000,
                    easing: Easing.linear,
                    useNativeDriver: true,
                })
            ),
            Animated.loop(
                Animated.sequence([
                    Animated.timing(tumble, {
                        toValue: 1,
                        duration: 9000,
                        easing: Easing.inOut(Easing.ease),
                        useNativeDriver: true,
                    }),
                    Animated.timing(tumble, {
                        toValue: 0,
                        duration: 9000,
                        easing: Easing.inOut(Easing.ease),
                        useNativeDriver: true,
                    }),
                ])
            ),
        ];

        loops.forEach((l) => l.start());
        return () => loops.forEach((l) => l.stop());
    }, [spinA, spinB, spinC, tumble, isActive]);

    const rotA = spinA.interpolate({ inputRange: [0, 1], outputRange: ["0deg", "360deg"] });
    const rotB = spinB.interpolate({ inputRange: [0, 1], outputRange: ["360deg", "0deg"] });
    const rotC = spinC.interpolate({ inputRange: [0, 1], outputRange: ["0deg", "360deg"] });
    const scaleY = tumble.interpolate({ inputRange: [0, 1], outputRange: [0.9, 1.08] });

    return (
        <View style={{ width: 340, height: 340 }}>
            <Animated.View
                style={{ position: "absolute", width: 340, height: 340, transform: [{ rotate: rotA }] }}
            >
                <Svg width="340" height="340" viewBox="0 0 340 340">
                    <Ellipse
                        cx={CENTER}
                        cy={CENTER}
                        rx={144}
                        ry={144}
                        stroke={colorAccent}
                        strokeWidth={1.6}
                        fill="none"
                        opacity={0.4}
                    />
                </Svg>
            </Animated.View>

            <Animated.View
                style={{
                    position: "absolute",
                    width: 340,
                    height: 340,
                    transform: [{ rotate: rotB }, { scaleY }],
                }}
            >
                <Svg width="340" height="340" viewBox="0 0 340 340">
                    <Ellipse
                        cx={CENTER}
                        cy={CENTER}
                        rx={156}
                        ry={56}
                        stroke={colorAccent}
                        strokeWidth={1.6}
                        fill="none"
                        opacity={0.5}
                    />
                </Svg>
            </Animated.View>

            <Animated.View
                style={{
                    position: "absolute",
                    width: 340,
                    height: 340,
                    transform: [{ rotate: rotC }, { scaleY }],
                }}
            >
                <Svg width="340" height="340" viewBox="0 0 340 340">
                    <Ellipse
                        cx={CENTER}
                        cy={CENTER}
                        rx={56}
                        ry={156}
                        stroke={colorAccent}
                        strokeWidth={1.6}
                        fill="none"
                        opacity={0.5}
                    />
                </Svg>
            </Animated.View>
        </View>
    );
}
