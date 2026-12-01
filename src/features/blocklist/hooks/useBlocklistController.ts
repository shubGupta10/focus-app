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

    const handleToggleApp = useCallback((packageName: string) => {
        if (engine.isSessionActive) return;
        const isCurrentlySelected = engine.selectedApps.includes(packageName);

        if (useAppStore.getState().hapticsEnabled) {
            try {
                Vibration.vibrate(8);
            } catch { }
        }
        engine.toggleApp(packageName);

        if (isCurrentlySelected) {
            showToast(i18n.t("apps.toasts.removed"))
        } else {
            showToast(i18n.t("apps.toasts.added"))
        }
    }, [engine.isSessionActive, engine.selectedApps, showToast, engine.toggleApp]);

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
