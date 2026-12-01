import * as Updates from "expo-updates";
import { useState } from "react";
import { Alert } from "react-native";
import i18n from "@/i18n";

export function useAppUpdate() {
    const [isChecking, setIsChecking] = useState(false);

    const checkForUpdates = async () => {
        if (__DEV__) {
            Alert.alert(
                i18n.t("updates.alerts.devModeTitle"),
                i18n.t("updates.alerts.devModeBody")
            );
            return;
        }

        if (!Updates.isEnabled) {
            Alert.alert(
                i18n.t("updates.alerts.otaUnavailableTitle"),
                i18n.t("updates.alerts.otaUnavailableBody")
            );
            return;
        }

        try {
            setIsChecking(true);
            const updateCheck = await Updates.checkForUpdateAsync();

            if (updateCheck.isAvailable) {
                const fetchUpdate = await Updates.fetchUpdateAsync();

                if (fetchUpdate.isNew) {
                    Alert.alert(
                        i18n.t("updates.alerts.downloadedTitle"),
                        i18n.t("updates.alerts.downloadedBody"),
                        [
                            {
                                text: i18n.t("updates.alerts.restartLater"),
                                style: "cancel"
                            },
                            {
                                text: i18n.t("updates.alerts.restartNow"),
                                onPress: () => Updates.reloadAsync()
                            }
                        ]
                    );
                }
            } else {
                Alert.alert(
                    i18n.t("updates.alerts.upToDateTitle"),
                    i18n.t("updates.alerts.upToDateBody")
                );
            }
        } catch (error) {
            console.error("Failed to check for updates:", error);
            Alert.alert(
                i18n.t("updates.alerts.checkFailedTitle"),
                i18n.t("updates.alerts.checkFailedBody")
            );
        } finally {
            setIsChecking(false);
        }
    }

    return {
        isChecking,
        checkForUpdates
    }
}