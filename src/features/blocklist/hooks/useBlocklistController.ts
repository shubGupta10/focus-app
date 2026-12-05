import { useToast } from "@/contexts/ToastContext";
import { useFocusEngine } from "@/hooks/useFocusEngine";
import { useAppStore } from "@/store/useAppStore";
import { useCallback, useMemo, useState } from "react";
import { Vibration } from "react-native";
import i18n from "@/i18n";

export function useBlocklistController() {
    const engine = useFocusEngine();
    const { showToast } = useToast();
    const [searchQuery, setSearchQuery] = useState("");
    const [filterMode, setFilterMode] = useState<"all" | "guarded">("all");

    const filteredApps = useMemo(() => {
        return engine.installedApps.filter((app) => {

            const matchesSearch = app.name.toLowerCase().includes(searchQuery.toLowerCase());

            if (!matchesSearch) return false;

            if (filterMode === "guarded") {
                return engine.selectedApps.includes(app.packageName);
            }
            return true;
        })
    }, [engine.installedApps, searchQuery, filterMode, engine.selectedApps]);

    const { isSessionActive, selectedApps, toggleApp } = engine;

    const handleToggleApp = useCallback((packageName: string) => {
        if (isSessionActive) return;
        const isCurrentlySelected = selectedApps.includes(packageName);

        if (useAppStore.getState().hapticsEnabled) {
            try {
                Vibration.vibrate(8);
            } catch { }
        }
        toggleApp(packageName);

        if (isCurrentlySelected) {
            showToast(i18n.t("apps.toasts.removed"))
        } else {
            showToast(i18n.t("apps.toasts.added"))
        }
    }, [isSessionActive, selectedApps, showToast, toggleApp]);

    return {
        engine,
        searchQuery,
        setSearchQuery,
        filterMode,
        setFilterMode,
        filteredApps,
        handleToggleApp
    };
}
