import { useEffect, useMemo, useState } from "react";
import { Animated, Easing, View } from "react-native";
import Svg, { Circle, Line, Polygon } from "react-native-svg";
import { OrbBackgroundProps } from "./OrbBackgroundProps";

const CENTER = 170;

const MINUTE_HAND_LENGTH = 130;
const SECOND_HAND_LENGTH = 152;

interface Tick {
    x1: number;
    y1: number;
    x2: number;
    y2: number;
}

function buildTicks(radius: number, count: number, length: number, phase = 0): Tick[] {
    const ticks: Tick[] = [];
    for (let i = 0; i < count; i++) {
        const deg = (i / count) * 360 + phase;
        const rad = (deg - 90) * (Math.PI / 180);
        const inner = radius;
        const outer = radius + length;
        ticks.push({
            x1: CENTER + inner * Math.cos(rad),
            y1: CENTER + inner * Math.sin(rad),
            x2: CENTER + outer * Math.cos(rad),
            y2: CENTER + outer * Math.sin(rad),
        });
    }
    return ticks;
}

function Hand({
    length,
    width,
    opacity,
    colorAccent,
}: {
    length: number;
    width: number;
    opacity: number;
    colorAccent: string;
}) {
    const tipY = CENTER - length;
    const head = `${CENTER},${tipY - 3} ${CENTER - 5},${tipY + 9} ${CENTER + 5},${tipY + 9}`;
    return (
        <Svg width="340" height="340" viewBox="0 0 340 340">
            <Line
                x1={CENTER}
                y1={CENTER}
                x2={CENTER}
                y2={tipY + 5}
                stroke={colorAccent}
                strokeWidth={width}
                strokeLinecap="round"
                opacity={opacity}
            />
            <Polygon points={head} fill={colorAccent} opacity={opacity} />
        </Svg>
    );
}

export function ClockworkBackground({ isActive, colorAccent }: OrbBackgroundProps) {
    const outerTicks = useMemo(() => buildTicks(146, 48, 5), []);
    const innerTicks = useMemo(() => buildTicks(116, 36, 4), []);
    const hourTicks = useMemo(() => buildTicks(134, 12, 7), []);

    const [outerSpin] = useState(() => new Animated.Value(0));
    const [innerSpin] = useState(() => new Animated.Value(0));
    const [minuteSpin] = useState(() => new Animated.Value(0));
    const [secondSpin] = useState(() => new Animated.Value(0));
    const [pulse] = useState(() => new Animated.Value(0));

    useEffect(() => {
        if (!isActive) {
            outerSpin.setValue(0);
            innerSpin.setValue(0);
            minuteSpin.setValue(0);
            secondSpin.setValue(0);
            pulse.setValue(0);
            return;
        }

        const outerLoop = Animated.loop(
            Animated.timing(outerSpin, {
                toValue: 1,
                duration: 160000,
                easing: Easing.linear,
                useNativeDriver: true,
            })
        );

        const innerLoop = Animated.loop(
            Animated.timing(innerSpin, {
                toValue: 1,
                duration: 100000,
                easing: Easing.linear,
                useNativeDriver: true,
            })
        );

        const minuteLoop = Animated.loop(
            Animated.timing(minuteSpin, {
                toValue: 1,
                duration: 3600000,
                easing: Easing.linear,
                useNativeDriver: true,
            })
        );

        const secondLoop = Animated.loop(
            Animated.timing(secondSpin, {
                toValue: 1,
                duration: 60000,
                easing: Easing.linear,
                useNativeDriver: true,
            })
        );

        const pulseLoop = Animated.loop(
            Animated.sequence([
                Animated.timing(pulse, {
                    toValue: 1,
                    duration: 8000,
                    easing: Easing.inOut(Easing.ease),
                    useNativeDriver: true,
                }),
                Animated.timing(pulse, {
                    toValue: 0,
                    duration: 8000,
                    easing: Easing.inOut(Easing.ease),
                    useNativeDriver: true,
                }),
            ])
        );

        outerLoop.start();
        innerLoop.start();
        minuteLoop.start();
        secondLoop.start();
        pulseLoop.start();

        return () => {
            outerLoop.stop();
            innerLoop.stop();
            minuteLoop.stop();
            secondLoop.stop();
            pulseLoop.stop();
        };
    }, [outerSpin, innerSpin, minuteSpin, secondSpin, pulse, isActive]);

    const outerRotation = outerSpin.interpolate({
        inputRange: [0, 1],
        outputRange: ["0deg", "360deg"],
    });
    const innerRotation = innerSpin.interpolate({
        inputRange: [0, 1],
        outputRange: ["360deg", "0deg"],
    });
    const minuteRotation = minuteSpin.interpolate({
        inputRange: [0, 1],
        outputRange: ["0deg", "360deg"],
    });
    const secondRotation = secondSpin.interpolate({
        inputRange: [0, 1],
        outputRange: ["0deg", "360deg"],
    });
    const ringOpacity = pulse.interpolate({
        inputRange: [0, 1],
        outputRange: [0.8, 1],
    });

    return (
        <View style={{ width: 340, height: 340 }}>
            <Animated.View
                style={{
                    position: "absolute",
                    width: 340,
                    height: 340,
                    opacity: ringOpacity,
                }}
            >
                <Animated.View
                    style={{
                        position: "absolute",
                        width: 340,
                        height: 340,
                        transform: [{ rotate: outerRotation }],
                    }}
                >
                    <Svg width="340" height="340" viewBox="0 0 340 340">
                        <Circle
                            cx={CENTER}
                            cy={CENTER}
                            r={146}
                            stroke={colorAccent}
                            strokeWidth={1.4}
                            fill="none"
                            opacity={0.22}
                        />
                        {outerTicks.map((tick, i) => (
                            <Line
                                key={`o-${i}`}
                                x1={tick.x1}
                                y1={tick.y1}
                                x2={tick.x2}
                                y2={tick.y2}
                                stroke={colorAccent}
                                strokeWidth={1.6}
                                strokeLinecap="round"
                                opacity={0.28}
                            />
                        ))}
                    </Svg>
                </Animated.View>

                <Svg
                    width="340"
                    height="340"
                    viewBox="0 0 340 340"
                    style={{ position: "absolute" }}
                >
                    {hourTicks.map((tick, i) => (
                        <Line
                            key={`h-${i}`}
                            x1={tick.x1}
                            y1={tick.y1}
                            x2={tick.x2}
                            y2={tick.y2}
                            stroke={colorAccent}
                            strokeWidth={1.8}
                            strokeLinecap="round"
                            opacity={0.16}
                        />
                    ))}
                </Svg>

                <Animated.View
                    style={{
                        position: "absolute",
                        width: 340,
                        height: 340,
                        transform: [{ rotate: innerRotation }],
                    }}
                >
                    <Svg width="340" height="340" viewBox="0 0 340 340">
                        <Circle
                            cx={CENTER}
                            cy={CENTER}
                            r={116}
                            stroke={colorAccent}
                            strokeWidth={1.2}
                            fill="none"
                            opacity={0.18}
                        />
                        {innerTicks.map((tick, i) => (
                            <Line
                                key={`i-${i}`}
                                x1={tick.x1}
                                y1={tick.y1}
                                x2={tick.x2}
                                y2={tick.y2}
                                stroke={colorAccent}
                                strokeWidth={1.3}
                                strokeLinecap="round"
                                opacity={0.24}
                            />
                        ))}
                    </Svg>
                </Animated.View>

                <Animated.View
                    style={{
                        position: "absolute",
                        width: 340,
                        height: 340,
                        transform: [{ rotate: minuteRotation }],
                    }}
                >
                    <Hand
                        length={MINUTE_HAND_LENGTH}
                        width={3}
                        opacity={0.75}
                        colorAccent={colorAccent}
                    />
                </Animated.View>

                <Animated.View
                    style={{
                        position: "absolute",
                        width: 340,
                        height: 340,
                        transform: [{ rotate: secondRotation }],
                    }}
                >
                    <Hand
                        length={SECOND_HAND_LENGTH}
                        width={1.6}
                        opacity={0.9}
                        colorAccent={colorAccent}
                    />
                </Animated.View>

                <Svg
                    width="340"
                    height="340"
                    viewBox="0 0 340 340"
                    style={{ position: "absolute" }}
                >
                    <Circle cx={CENTER} cy={CENTER} r={4} fill={colorAccent} opacity={0.85} />
                </Svg>
            </Animated.View>
        </View>
    );
}
