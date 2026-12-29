import { AnimatedPressable } from "@/components/AnimatedPressable";
import { SpringPressable } from "@/components/SpringPressable";
import { useTheme } from "@/contexts/ThemeContext";
import { AppList } from "@/features/blocklist/components/AppList";
import { BlocklistSearchHeader } from "@/features/blocklist/components/BlocklistSearchHeader";
import Ionicons from "@expo/vector-icons/Ionicons";
import { useEffect, useMemo, useRef, useState } from "react";
import { Modal, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import FocusBlocker from "../../../../../modules/focus-blocker/src/FocusBlockerModule";
import { useTranslation } from "react-i18next";

interface RoutineAppSelectionModalProps {
    visible: boolean;
    initialSelectedApps: string[];
    onClose: () => void;
    onSave: (selectedApps: string[]) => void;
}


export function RoutineAppSelectionModal({
    visible,
    initialSelectedApps,
    onClose,
    onSave
}: RoutineAppSelectionModalProps) {
    const { t } = useTranslation();
    const { colors, activeStyle } = useTheme();
    const [installedApps, setInstalledApps] = useState<any[]>([]);
    const [isListReady, setIsListReady] = useState(false);
    const hasLoadedRef = useRef(false);
    const [draftSelectedApps, setDraftSelectedApps] = useState<string[] | null>(null);
    const [searchQuery, setSearchQuery] = useState("");
    const [filteredMode, setFilteredMode] = useState<"all" | "guarded">("all");

    const selectedApps = draftSelectedApps ?? initialSelectedApps;

    useEffect(() => {
        if (!visible) return;
        let cancelled = false;
        let timerId: ReturnType<typeof setTimeout> | null = null;

        const frameId = requestAnimationFrame(() => {
            timerId = setTimeout(() => {
                if (!cancelled) {
                    setIsListReady(true);
                }
            }, 0);
        });

        if (!hasLoadedRef.current) {
            FocusBlocker.getInstalledApps().then((apps: any) => {
                if (cancelled) return;
                const sortedApps = [...(apps || [])].sort((a: any, b: any) =>
                    a.name.localeCompare(b.name, undefined, {
                        sensitivity: "base",
                    })
                );
                hasLoadedRef.current = true;
                setInstalledApps(sortedApps);
            });
        }

        return () => {
            cancelled = true;
            cancelAnimationFrame(frameId);
            if (timerId !== null) clearTimeout(timerId);
        };
    }, [visible]);

    const handleClose = () => {
        setIsListReady(false);
        setDraftSelectedApps(null);
        setSearchQuery("");
        setFilteredMode("all");
        onClose();
    };

    const handleSave = () => {
        onSave(selectedApps);
        setIsListReady(false);
        setDraftSelectedApps(null);
        setSearchQuery("");
        setFilteredMode("all");
    };


    const filteredApps = useMemo(() => {
        return installedApps.filter((app) => {
            const matchesSearch = app.name.toLowerCase().includes(searchQuery.toLowerCase());

            if (!matchesSearch) return false;

            if (filteredMode === "guarded") {
                return selectedApps.includes(app.packageName);
            }
            return true;
        })
    }, [installedApps, searchQuery, filteredMode, selectedApps]);


    const handleToggleApp = (packageName: string) => {
        setDraftSelectedApps((prev) => {
            const current = prev ?? initialSelectedApps;
            return current.includes(packageName)
                ? current.filter((p) => p !== packageName)
                : [...current, packageName];
        });
    };

    return (
        <Modal visible={visible} animationType="slide" presentationStyle="pageSheet" onRequestClose={handleClose}>
            <SafeAreaView className="flex-1 bg-background" style={activeStyle}>
                <View className="flex-row items-center justify-between px-6 pt-5 pb-4">
                    <AnimatedPressable
                        onPress={handleClose}
                        hitSlop={4}
                        scaleTo={0.88}
                        hapticMode="light"
                        className="w-11 h-11 rounded-full bg-surfaceElevated items-center justify-center"
                        accessibilityRole="button"
                        accessibilityLabel={t("routines.appSelection.closeA11y")}
                    >
                        <Ionicons name="close" size={20} color={colors.textSecondary} />
                    </AnimatedPressable>

                    <Text className="text-text font-black text-lg">
                        {t("routines.appSelection.title")}
                    </Text>
                    <SpringPressable
                        animation="pill"
                        onPress={handleSave}
                        hapticMode="light"
                        className="bg-accent px-5 py-2.5 rounded-full"
                        accessibilityRole="button"
                        accessibilityLabel={t("routines.appSelection.saveA11y")}
                    >
                        <Text className="text-accentForeground font-bold text-sm">
                            {t("common.actions.save")}
                        </Text>
                    </SpringPressable>
                </View>

                <View className="flex-row items-center justify-between px-6 pb-3">
                    <Text className="text-textSecondary text-sm flex-1 mr-3">
                        {selectedApps.length === 0
                            ? t("routines.appSelection.usingDefault", {
                                defaultValue: "Using your default Blocked Apps.",
                            })
                            : t("routines.appSelection.selectedCount", { count: selectedApps.length })}
                    </Text>

                    {selectedApps.length > 0 && (
                        <AnimatedPressable
                            onPress={() => setDraftSelectedApps([])}
                            scaleTo={0.94}
                            hapticMode="light"
                            hitSlop={8}
                            className="px-3.5 py-1.5 rounded-full bg-surfaceElevated"
                            accessibilityRole="button"
                            accessibilityLabel={t("routines.appSelection.useDefaultA11y", {
                                defaultValue: "Clear custom selection and use default Blocked Apps",
                            })}
                        >
                            <Text className="text-textSecondary font-bold text-xs">
                                {t("routines.appSelection.useDefaultAction", {
                                    defaultValue: "Use Default",
                                })}
                            </Text>
                        </AnimatedPressable>
                    )}
                </View>

                <BlocklistSearchHeader
                    searchQuery={searchQuery}
                    setSearchQuery={setSearchQuery}
                    filterMode={filteredMode}
                    setFilterMode={setFilteredMode}
                    installedAppsCount={installedApps.length}
                    selectedAppsCount={selectedApps.length}
                />

                <View className="flex-1 px-6">
                    <AppList
                        installedAppsLength={isListReady ? installedApps.length : 0}
                        filteredApps={isListReady ? filteredApps : []}
                        searchQuery={searchQuery}
                        setSearchQuery={setSearchQuery}
                        selectedApps={selectedApps}
                        isSessionActive={false}
                        handleToggleApp={handleToggleApp}
                        onShowAllApps={() => setFilteredMode("all")}
                    />
                </View>
            </SafeAreaView>
        </Modal>
    )
}