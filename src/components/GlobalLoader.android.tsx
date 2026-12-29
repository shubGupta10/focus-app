import React, { useMemo } from 'react';
import { View } from 'react-native';
import { Host, LoadingIndicator } from '@expo/ui/jetpack-compose';
import { size as composeSize } from '@expo/ui/jetpack-compose/modifiers';
import { useTheme } from '@/contexts/ThemeContext';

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

export function GlobalLoader({ color, size = 'medium', fullScreen = false }: GlobalLoaderProps) {
    const { colors, isDarkMode } = useTheme();
    const activeColor = color || colors.accent;
    const dimensions = LOADER_SIZES[size];
    const indicatorModifiers = useMemo(() => [composeSize(dimensions, dimensions)], [dimensions]);

    const LoaderContent = (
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
