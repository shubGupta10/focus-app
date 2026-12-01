import AsyncStorage from '@react-native-async-storage/async-storage';
import { useSQLiteContext } from "expo-sqlite";
import { Alert } from "react-native";
import { usePermissions } from "@/hooks/usePermissions";
import i18n from "@/i18n";

export function useSettingsController() {
    const db = useSQLiteContext();
    const permissions = usePermissions();

    const resetAllData = () => {
        Alert.alert(
            i18n.t("settings.dangerZone.confirmTitle"),
            i18n.t("settings.dangerZone.confirmBody"),
            [
                { text: i18n.t("common.actions.cancel"), style: "cancel" },
                {
                    text: i18n.t("settings.dangerZone.confirmButton"),
                    style: "destructive",
                    onPress: async () => {
                        try {
                            await db.execAsync(`
                                DELETE FROM sessions;
                                DELETE FROM blocked_attempts;
                                UPDATE user_stats SET total_coins = 0, current_streak = 0, longest_streak = 0, last_active_date = NULL, total_focus_seconds = 0 WHERE id = 1;
                            `);
                            await AsyncStorage.removeItem('active_session');
                            Alert.alert(
                                i18n.t("common.alerts.done"),
                                i18n.t("settings.dangerZone.resetDoneBody")
                            );
                        } catch (e: any) {
                            Alert.alert(i18n.t("common.alerts.error"), e.message);
                        }
                    },
                },
            ]
        );
    };

    return {
        ...permissions,
        resetAllData,
    };
}
