import { View } from "react-native";
import Svg, { Path } from "react-native-svg";

interface ShieldIconProps {
    size?: number;
    color?: string;
}

export function ShieldIcon({ size = 20, color = "#6366F1" }: ShieldIconProps) {
    return (
        <View style={{ width: size, height: size, alignItems: "center", justifyContent: "center" }}>
            <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
                <Path
                    d="M12 2.5L4.5 5.6V11.3C4.5 16.25 7.7 20.65 12 22C16.3 20.65 19.5 16.25 19.5 11.3V5.6L12 2.5Z"
                    fill={color}
                    fillOpacity={0.16}
                    stroke={color}
                    strokeWidth={1.85}
                    strokeLinejoin="round"
                />
                <Path
                    d="M12 5.2L6.9 7.3V11.35C6.9 14.9 9.05 18.15 12 19.35C14.95 18.15 17.1 14.9 17.1 11.35V7.3L12 5.2Z"
                    fill={color}
                    fillOpacity={0.12}
                />
                <Path
                    d="M9.3 12.1L11.2 14L15 10.1"
                    stroke={color}
                    strokeWidth={2}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                />
            </Svg>
        </View>
    );
}
