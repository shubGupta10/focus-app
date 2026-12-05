import { useEffect, useRef, useState } from "react";
import { Animated, Easing, View } from "react-native";
import Svg, { Circle } from "react-native-svg";
import { OrbBackgroundProps } from "./OrbBackgroundProps";

export function ZenRipplesBackground({ isActive, colorAccent }: OrbBackgroundProps) {
    const [anims] = useState(() => [...Array(5)].map(() => new Animated.Value(0)));
    const timeouts = useRef<ReturnType<typeof setTimeout>[]>([]);

    useEffect(() => {
        timeouts.current.forEach(clearTimeout);
        timeouts.current = [];

        if (!isActive) {
            anims.forEach(a => {
                a.stopAnimation();
                a.setValue(0);
            });
            return;
        }

        const duration = 9000; // Calm, peaceful zen pace (1.8s release)
        const stagger = duration / anims.length;

        anims.forEach((anim, index) => {
            anim.setValue(0);
            
            const timeout = setTimeout(() => {
                Animated.loop(
                    Animated.timing(anim, {
                        toValue: 1,
                        duration: duration,
                        easing: Easing.out(Easing.ease),
                        useNativeDriver: true,
                    })
                ).start();
            }, index * stagger);
            
            timeouts.current.push(timeout);
        });

        return () => {
            anims.forEach(a => a.stopAnimation());
            timeouts.current.forEach(clearTimeout);
            timeouts.current = [];
        };
    }, [isActive, anims]);

    const getScale = (anim: Animated.Value) => anim.interpolate({
        inputRange: [0, 1],
        outputRange: [1, 2.2] // expand further out
    });

    const getOpacity = (anim: Animated.Value) => anim.interpolate({
        inputRange: [0, 0.1, 1],
        outputRange: [0, 0.4, 0]
    });

    return (
        <View style={{ width: 340, height: 340 }}>
            {!isActive ? (
                /* Idle: 3 resting ripples */
                <View style={{ position: 'absolute', width: 340, height: 340 }}>
                    <Svg width="340" height="340" viewBox="0 0 340 340">
                        <Circle cx="170" cy="170" r="110" fill="none" stroke={colorAccent} strokeWidth="1.8" opacity={0.35} />
                        <Circle cx="170" cy="170" r="128" fill="none" stroke={colorAccent} strokeWidth="1.5" opacity={0.24} />
                        <Circle cx="170" cy="170" r="146" fill="none" stroke={colorAccent} strokeWidth="1.2" opacity={0.15} />
                    </Svg>
                </View>
            ) : (
                /* Running: active expanding ripples only */
                anims.map((anim, index) => (
                    <Animated.View key={`ripple-${index}`} style={{
                        position: 'absolute',
                        width: 340, height: 340,
                        transform: [{ scale: getScale(anim) }],
                        opacity: getOpacity(anim)
                    }}>
                        <Svg width="340" height="340" viewBox="0 0 340 340">
                            <Circle cx="170" cy="170" r="110" fill="none" stroke={colorAccent} strokeWidth="2" />
                        </Svg>
                    </Animated.View>
                ))
            )}
        </View>
    );
}
