import { Animated } from "react-native";

export interface OrbBackgroundProps {
    isActive: boolean;
    colorAccent: string;
    colorTrack: string;
    colorDotCenter: string;
    outerRadius: number;
    innerRadius: number;
    // For Classic theme backward compatibility
    sessionProgress?: number | null;
    minuteProgress?: number | null;
    // 0 → 1 while the user holds to end the session, so themes can react in their own way
    holdProgress?: Animated.Value;
}
