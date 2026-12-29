import React, { useEffect, useMemo } from 'react';
import { Platform, View } from 'react-native';
import { Host, LoadingIndicator } from '@expo/ui/jetpack-compose';
import { size as composeSize } from '@expo/ui/jetpack-compose/modifiers';
import Animated, {
    useSharedValue,
    useAnimatedStyle,
    useAnimatedProps,
    withRepeat,
    withTiming,
    Easing,
} from 'react-native-reanimated';
import Svg, { Circle } from 'react-native-svg';
import { useTheme } from '@/contexts/ThemeContext';

const AnimatedCircle = Animated.createAnimatedComponent(Circle);

interface GlobalLoaderProps {
    color?: string;
    size?: 'small' | 'medium' | 'large';
    fullScreen?: boolean;
}

const LOADER_SIZES = {
    small: 24,
    medium: 48,
    large: 64,
} as const;

function FallbackSpinner({ color, dimensions }: { color: string; dimensions: number }) {
    const strokeWidth = dimensions * 0.12;
    const radius = (dimensions - strokeWidth) / 2;
    const circumference = radius * 2 * Math.PI;

    const rotation = useSharedValue(0);
    const progress = useSharedValue(0);

    useEffect(() => {
        rotation.set(withRepeat(
            withTiming(360, { duration: 1000, easing: Easing.linear }),
            -1,
            false
        ));

        progress.set(withRepeat(
            withTiming(1, { duration: 1500, easing: Easing.inOut(Easing.ease) }),
            -1,
            true
        ));
    }, [progress, rotation]);

    const animatedStyle = useAnimatedStyle(() => ({
        transform: [{ rotate: `${rotation.value}deg` }],
    }));

    const animatedProps = useAnimatedProps(() => ({
        strokeDashoffset: circumference - (0.15 + progress.value * 0.6) * circumference,
    }));

    return (
        <View style={{ width: dimensions, height: dimensions, alignItems: 'center', justifyContent: 'center' }}>
            <Animated.View style={[{ width: dimensions, height: dimensions }, animatedStyle]}>
                <Svg width={dimensions} height={dimensions} viewBox={`0 0 ${dimensions} ${dimensions}`}>
                    <AnimatedCircle
                        cx={dimensions / 2}
                        cy={dimensions / 2}
                        r={radius}
                        stroke={color}
                        strokeWidth={strokeWidth}
                        fill="none"
                        strokeLinecap="round"
                        strokeDasharray={circumference}
                        animatedProps={animatedProps}
                    />
                </Svg>
            </Animated.View>
        </View>
    );
}

export function GlobalLoader({ color, size = 'medium', fullScreen = false }: GlobalLoaderProps) {
    const { colors, isDarkMode } = useTheme();
    const activeColor = color || colors.accent;
    const dimensions = LOADER_SIZES[size];
    const indicatorModifiers = useMemo(() => [composeSize(dimensions, dimensions)], [dimensions]);

    const LoaderContent = Platform.OS === 'android' ? (
        <Host
            pointerEvents="none"
            colorScheme={isDarkMode ? 'dark' : 'light'}
            style={{ width: dimensions, height: dimensions }}
        >
            <LoadingIndicator
                color={activeColor}
                modifiers={indicatorModifiers}
            />
        </Host>
    ) : (
        <FallbackSpinner color={activeColor} dimensions={dimensions} />
    );

    if (fullScreen) {
        return (
            <View className="flex-1 items-center justify-center bg-background">
                {LoaderContent}
            </View>
        );
    }

    return LoaderContent;
}
