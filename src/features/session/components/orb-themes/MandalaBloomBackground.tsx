import { useEffect, useState } from "react";
import { Animated, Easing, View } from "react-native";
import Svg, { Circle, Defs, Ellipse, G, RadialGradient, Stop } from "react-native-svg";
import { OrbBackgroundProps } from "./OrbBackgroundProps";

const CENTER = 170;

const OUTER_PETALS = 12;
const OUTER_RADIUS = 128;
const OUTER_LENGTH = 26;
const OUTER_WIDTH = 9;

const MID_PETALS = 8;
const MID_RADIUS = 101;
const MID_LENGTH = 18;
const MID_WIDTH = 7;

const OUTER_DOTS = 12;
const MID_DOTS = 16;

const OUTER_ROTATION_DURATION = 80000;
const MID_ROTATION_DURATION = 110000;
const GLOW_PULSE_DURATION = 9000;

export function MandalaBloomBackground({
    isActive,
    colorAccent,
    outerRadius,
}: OrbBackgroundProps) {
    const outerTipRadius = OUTER_RADIUS + OUTER_LENGTH;
    const midDotRadius = outerRadius ? outerRadius * 0.72 : 112;

    const [outerSpin] = useState(() => new Animated.Value(0));
    const [midSpin] = useState(() => new Animated.Value(0));
    const [glow] = useState(() => new Animated.Value(0));

    useEffect(() => {
        if (!isActive) {
            outerSpin.setValue(0);
            midSpin.setValue(0);
            glow.setValue(0);
            return;
        }

        const outerLoop = Animated.loop(
            Animated.timing(outerSpin, {
                toValue: 1,
                duration: OUTER_ROTATION_DURATION,
                easing: Easing.linear,
                useNativeDriver: true,
            })
        );

        const midLoop = Animated.loop(
            Animated.timing(midSpin, {
                toValue: 1,
                duration: MID_ROTATION_DURATION,
                easing: Easing.linear,
                useNativeDriver: true,
            })
        );

        const glowLoop = Animated.loop(
            Animated.sequence([
                Animated.timing(glow, {
                    toValue: 1,
                    duration: GLOW_PULSE_DURATION / 2,
                    easing: Easing.inOut(Easing.ease),
                    useNativeDriver: true,
                }),
                Animated.timing(glow, {
                    toValue: 0,
                    duration: GLOW_PULSE_DURATION / 2,
                    easing: Easing.inOut(Easing.ease),
                    useNativeDriver: true,
                }),
            ])
        );

        outerLoop.start();
        midLoop.start();
        glowLoop.start();

        return () => {
            outerLoop.stop();
            midLoop.stop();
            glowLoop.stop();
        };
    }, [isActive, outerSpin, midSpin, glow]);

    const outerRotation = outerSpin.interpolate({
        inputRange: [0, 1],
        outputRange: ["0deg", "360deg"],
    });
    const midRotation = midSpin.interpolate({
        inputRange: [0, 1],
        outputRange: ["360deg", "0deg"],
    });
    const glowOpacity = glow.interpolate({
        inputRange: [0, 1],
        outputRange: [0.5, 0.8],
    });

    return (
        <View style={{ width: 340, height: 340 }}>
            {/* Soft meditative glow (visible in full orb preview) */}
            <Animated.View
                style={{
                    position: "absolute",
                    width: 340,
                    height: 340,
                    opacity: glowOpacity,
                }}
            >
                <Svg width="340" height="340" viewBox="0 0 340 340">
                    <Defs>
                        <RadialGradient
                            id="mandalaGlow"
                            cx={CENTER}
                            cy={CENTER}
                            r={142}
                            gradientUnits="userSpaceOnUse"
                        >
                            <Stop offset="0" stopColor={colorAccent} stopOpacity="0.16" />
                            <Stop offset="0.5" stopColor={colorAccent} stopOpacity="0.06" />
                            <Stop offset="1" stopColor={colorAccent} stopOpacity="0" />
                        </RadialGradient>
                    </Defs>
                    <Circle cx={CENTER} cy={CENTER} r={142} fill="url(#mandalaGlow)" />
                </Svg>
            </Animated.View>

            {/* Inner petals + dot ring (counter-rotating) */}
            <Animated.View
                style={{
                    position: "absolute",
                    width: 340,
                    height: 340,
                    transform: [{ rotate: midRotation }],
                }}
            >
                <Svg width="340" height="340" viewBox="0 0 340 340">
                    <Defs>
                        <RadialGradient id="midPetalFill" cx="50%" cy="30%" r="70%">
                            <Stop offset="0%" stopColor="#ffffff" stopOpacity="0.34" />
                            <Stop offset="45%" stopColor={colorAccent} stopOpacity="0.42" />
                            <Stop offset="100%" stopColor={colorAccent} stopOpacity="0.08" />
                        </RadialGradient>
                    </Defs>
                    {Array.from({ length: MID_PETALS }).map((_, i) => {
                        const angle = (i / MID_PETALS) * 360;
                        return (
                            <G key={`mid-petal-${i}`} transform={`rotate(${angle} ${CENTER} ${CENTER})`}>
                                <Ellipse
                                    cx={CENTER}
                                    cy={CENTER - MID_RADIUS}
                                    rx={MID_WIDTH}
                                    ry={MID_LENGTH}
                                    fill="url(#midPetalFill)"
                                    stroke={colorAccent}
                                    strokeWidth={0.8}
                                    opacity={0.6}
                                />
                            </G>
                        );
                    })}
                    {Array.from({ length: MID_DOTS }).map((_, i) => {
                        const angle = (i / MID_DOTS) * 360;
                        const a = (angle - 90) * (Math.PI / 180);
                        return (
                            <Circle
                                key={`mid-dot-${i}`}
                                cx={CENTER + midDotRadius * Math.cos(a)}
                                cy={CENTER + midDotRadius * Math.sin(a)}
                                r={1.4}
                                fill={colorAccent}
                                opacity={0.5}
                            />
                        );
                    })}
                </Svg>
            </Animated.View>

            {/* Outer petals + bright tip dots (rotating clockwise) */}
            <Animated.View
                style={{
                    position: "absolute",
                    width: 340,
                    height: 340,
                    transform: [{ rotate: outerRotation }],
                }}
            >
                <Svg width="340" height="340" viewBox="0 0 340 340">
                    <Defs>
                        <RadialGradient id="outerPetalFill" cx="50%" cy="28%" r="72%">
                            <Stop offset="0%" stopColor="#ffffff" stopOpacity="0.4" />
                            <Stop offset="45%" stopColor={colorAccent} stopOpacity="0.5" />
                            <Stop offset="100%" stopColor={colorAccent} stopOpacity="0.1" />
                        </RadialGradient>
                    </Defs>
                    {Array.from({ length: OUTER_PETALS }).map((_, i) => {
                        const angle = (i / OUTER_PETALS) * 360;
                        return (
                            <G key={`outer-petal-${i}`} transform={`rotate(${angle} ${CENTER} ${CENTER})`}>
                                <Ellipse
                                    cx={CENTER}
                                    cy={CENTER - OUTER_RADIUS}
                                    rx={OUTER_WIDTH}
                                    ry={OUTER_LENGTH}
                                    fill="url(#outerPetalFill)"
                                    stroke={colorAccent}
                                    strokeWidth={0.9}
                                    opacity={0.66}
                                />
                            </G>
                        );
                    })}
                    {Array.from({ length: OUTER_DOTS }).map((_, i) => {
                        const angle = (i / OUTER_DOTS) * 360;
                        const a = (angle - 90) * (Math.PI / 180);
                        return (
                            <Circle
                                key={`outer-dot-${i}`}
                                cx={CENTER + outerTipRadius * Math.cos(a)}
                                cy={CENTER + outerTipRadius * Math.sin(a)}
                                r={1.7}
                                fill="#ffffff"
                                opacity={0.75}
                            />
                        );
                    })}
                </Svg>
            </Animated.View>
        </View>
    );
}
