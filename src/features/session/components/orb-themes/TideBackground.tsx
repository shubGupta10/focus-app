import { useEffect, useMemo, useState } from "react";
import { Animated, Easing, View } from "react-native";
import Svg, { Circle, Path } from "react-native-svg";
import { OrbBackgroundProps } from "./OrbBackgroundProps";

const CENTER = 170;
const CLIP_RADIUS = 156;
const WAVE_WIDTH = 70;

function wavePaths(yBase: number, amplitude: number, wavelength: number, phase: number) {
    const points: { x: number; y: number }[] = [];
    for (let x = -60; x <= 400; x += 8) {
        points.push({
            x,
            y: yBase + amplitude * Math.sin((x / wavelength) * Math.PI * 2 + phase),
        });
    }
    const surface = "M " + points.map((p) => `${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(" L ");
    const fill = surface + " L 400 700 L -60 700 Z";
    return { surface, fill };
}

export function TideBackground({
    isActive,
    colorAccent,
    sessionProgress,
    minuteProgress,
    holdProgress,
}: OrbBackgroundProps) {
    const [waveA] = useState(() => new Animated.Value(0));
    const [waveB] = useState(() => new Animated.Value(0));

    useEffect(() => {
        if (!isActive) {
            waveA.setValue(0);
            waveB.setValue(0);
            return;
        }

        const loopA = Animated.loop(
            Animated.timing(waveA, {
                toValue: 1,
                duration: 14000,
                easing: Easing.linear,
                useNativeDriver: true,
            })
        );
        const loopB = Animated.loop(
            Animated.timing(waveB, {
                toValue: 1,
                duration: 9000,
                easing: Easing.linear,
                useNativeDriver: true,
            })
        );

        loopA.start();
        loopB.start();

        return () => {
            loopA.stop();
            loopB.stop();
        };
    }, [waveA, waveB, isActive]);

    const translateA = waveA.interpolate({ inputRange: [0, 1], outputRange: [0, -WAVE_WIDTH] });
    const translateB = waveB.interpolate({ inputRange: [0, 1], outputRange: [0, WAVE_WIDTH] });

    const isPreview = minuteProgress === null || minuteProgress === undefined;
    const elapsed = isPreview ? 0.6 : Math.max(0, Math.min(1, 1 - (sessionProgress ?? 0)));

    const top = CENTER - CLIP_RADIUS;
    const bottom = CENTER + CLIP_RADIUS;
    const baseLevel = bottom - elapsed * (bottom - top);

    const back = useMemo(() => wavePaths(baseLevel + 6, 8, WAVE_WIDTH, 0), [baseLevel]);
    const front = useMemo(() => wavePaths(baseLevel, 9, WAVE_WIDTH, 2.4), [baseLevel]);

    const holdShift = holdProgress
        ? holdProgress.interpolate({
            inputRange: [0, 1],
            outputRange: [0, top - baseLevel],
        })
        : undefined;

    const R = CLIP_RADIUS;

    return (
        <View style={{ width: 340, height: 340 }}>
            <View
                style={{
                    position: "absolute",
                    left: CENTER - R,
                    top: CENTER - R,
                    width: 2 * R,
                    height: 2 * R,
                    borderRadius: R,
                    overflow: "hidden",
                }}
            >
                <Animated.View
                    style={{
                        position: "absolute",
                        left: -(CENTER - R),
                        top: -(CENTER - R),
                        width: 340,
                        height: 340,
                        transform: holdShift ? [{ translateY: holdShift }] : undefined,
                    }}
                >
                    <Animated.View
                        style={{
                            position: "absolute",
                            left: 0,
                            top: 0,
                            width: 340,
                            height: 340,
                            transform: [{ translateX: translateA }],
                        }}
                    >
                        <Svg width="340" height="340" viewBox="0 0 340 340">
                            <Path d={back.fill} fill={colorAccent} opacity={0.22} />
                        </Svg>
                    </Animated.View>
                    <Animated.View
                        style={{
                            position: "absolute",
                            left: 0,
                            top: 0,
                            width: 340,
                            height: 340,
                            transform: [{ translateX: translateB }],
                        }}
                    >
                        <Svg width="340" height="340" viewBox="0 0 340 340">
                            <Path d={front.fill} fill={colorAccent} opacity={0.4} />
                            <Path
                                d={front.surface}
                                stroke={colorAccent}
                                strokeWidth={2}
                                strokeLinecap="round"
                                fill="none"
                                opacity={0.6}
                            />
                        </Svg>
                    </Animated.View>
                </Animated.View>
            </View>

            <Svg width="340" height="340" viewBox="0 0 340 340">
                <Circle
                    cx={CENTER}
                    cy={CENTER}
                    r={CLIP_RADIUS}
                    stroke={colorAccent}
                    strokeWidth={1.5}
                    fill="none"
                    opacity={0.35}
                />
            </Svg>
        </View>
    );
}
