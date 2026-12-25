import { useToast } from "@/contexts/ToastContext";
import { useFocusEngine } from "@/hooks/useFocusEngine";
import { useRoutine } from "@/hooks/useRoutines";
import { Routine, RoutineInput } from "@/types/routine";
import { useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import { Alert } from "react-native";
import FocusBlocker from "../../../../modules/focus-blocker/src/FocusBlockerModule";
import { StarterTemplate } from "../components/RoutineEmptyState";
import { analytics, bucketCount, bucketDays, bucketMinutes } from "@/utils/analytics";
import { getRoutineDurationMinutes } from "@/utils/routineScheduler";
import i18n from "@/i18n";

function countCsv(value?: string): number {
    if (!value) return 0;
    return value.split(",").filter((item) => item.trim().length > 0).length;
}

function showAlarmScheduleFailedAlert() {
    Alert.alert(
        i18n.t("routines.alerts.alarmScheduleFailedTitle"),
        i18n.t("routines.alerts.alarmScheduleFailedBody")
    );
}

export function useRoutinesController() {
    const engine = useFocusEngine();
    const {
        routines,
        isLoading,
        loadRoutines,
        resyncRoutineAlarms,
        addRoutine,
        editRoutine,
        toggleRoutineState,
        removeRoutine
    } = useRoutine();
    const { showToast } = useToast();

    const [isModalVisible, setIsModalVisible] = useState(false);
    const [selectedRoutine, setSelectedRoutine] = useState<Routine | null>(null);

    useFocusEffect(
        useCallback(() => {
            let cancelled = false;
            loadRoutines();
            resyncRoutineAlarms()
                .then(({ failed }) => {
                    if (!cancelled && failed > 0) {
                        showAlarmScheduleFailedAlert();
                    }
                })
                .catch((error) => {
                    console.error("Failed to resync routine alarms:", error);
                });
            return () => {
                cancelled = true;
            };
        }, [loadRoutines, resyncRoutineAlarms])
    );

    const checkExactAlarm = (): boolean => {
        if (!FocusBlocker.hasExactAlarmPermission()) {
            Alert.alert(
                i18n.t("routines.alerts.exactAlarmTitle"),
                i18n.t("routines.alerts.exactAlarmBody"),
                [
                    { text: i18n.t("common.actions.cancel"), style: "cancel" },
                    { text: i18n.t("common.actions.openSettings"), onPress: () => FocusBlocker.requestExactAlarmPermission() }
                ]
            );
            return false;
        }
        return true;
    };

    const handleOpenCreate = (template?: StarterTemplate) => {
        if (engine.isSessionActive) return;
        if (!checkExactAlarm()) return;
        if (template) {
            setSelectedRoutine({
                id: 0,
                name: template.name,
                start_time: template.start_time,
                end_time: template.end_time,
                days_of_week: template.days_of_week,
                is_enabled: 1,
                is_strict: template.is_strict ? 1 : 0,
                blocked_apps: "",
                created_at: ""
            });
        } else {
            setSelectedRoutine(null);
        }
        setIsModalVisible(true);
    };

    const handleOpenEdit = useCallback((routine: Routine) => {
        if (engine.isSessionActive) return;
        setSelectedRoutine(routine);
        setIsModalVisible(true);
    }, [engine.isSessionActive]);

    const handleSaveRoutine = useCallback(async (input: RoutineInput) => {
        if (engine.isSessionActive) return;
        const windowMinutes = getRoutineDurationMinutes(input.start_time, input.end_time);
        if (selectedRoutine && selectedRoutine.id > 0) {
            const alarmScheduled = await editRoutine(selectedRoutine.id, input);
            if (alarmScheduled) {
                showToast(i18n.t("routines.toasts.updated", { name: input.name }));
            }
            analytics.track("routine_updated", {
                window_minutes_bucket: bucketMinutes(windowMinutes),
                is_strict: Boolean(input.is_strict),
                apps_changed: (selectedRoutine.blocked_apps ?? "") !== (input.blocked_apps ?? ""),
            });
            if (!alarmScheduled) {
                showAlarmScheduleFailedAlert();
            }
        } else {
            const fromTemplate = Boolean(selectedRoutine && selectedRoutine.id === 0);
            const alarmScheduled = await addRoutine(input);
            if (alarmScheduled) {
                showToast(i18n.t("routines.toasts.created", { name: input.name }));
            }
            analytics.track("routine_created", {
                window_minutes_bucket: bucketMinutes(windowMinutes),
                days_bucket: bucketCount(countCsv(input.days_of_week)),
                is_strict: Boolean(input.is_strict),
                app_count_bucket: bucketCount(countCsv(input.blocked_apps)),
                from_template: fromTemplate,
            });
            if (!alarmScheduled) {
                showAlarmScheduleFailedAlert();
            }
        }
    }, [engine.isSessionActive, selectedRoutine, editRoutine, addRoutine, showToast]);

    const handleDeleteRoutine = useCallback((id: number, name: string) => {
        if (engine.isSessionActive) return;
        Alert.alert(
            i18n.t("routines.alerts.deleteTitle"),
            i18n.t("routines.alerts.deleteBody", { name }),
            [
                { text: i18n.t("common.actions.cancel"), style: "cancel" },
                {
                    text: i18n.t("common.actions.delete"), style: "destructive", onPress: () => {
                        showToast(i18n.t("routines.toasts.deleted", { name }))
                        const routine = routines.find((r) => r.id === id);
                        const createdMs = routine?.created_at ? new Date(routine.created_at).getTime() : NaN;
                        const ageDays = Number.isFinite(createdMs) && createdMs > 0
                            ? Math.floor((Date.now() - createdMs) / 86400000)
                            : undefined;
                        analytics.track("routine_deleted", ageDays !== undefined ? { age_days_bucket: bucketDays(ageDays) } : {});
                        removeRoutine(id)
                    }
                }
            ]
        );
    }, [engine.isSessionActive, removeRoutine, routines, showToast]);

    const handleToggleRoutineState = useCallback(async (id: number, val: boolean) => {
        if (engine.isSessionActive) return;
        if (val && !checkExactAlarm()) {
            analytics.track("routine_toggled", { enabled: false, reason: "permission_missing" });
            return;
        }
        const alarmScheduled = await toggleRoutineState(id, val);
        if (!alarmScheduled) {
            showAlarmScheduleFailedAlert();
        }
        analytics.track("routine_toggled", { enabled: val });
    }, [engine.isSessionActive, toggleRoutineState]);

    return {
        engine,
        routines,
        isLoading,
        isModalVisible,
        setIsModalVisible,
        selectedRoutine,
        handleOpenCreate,
        handleOpenEdit,
        handleSaveRoutine,
        handleDeleteRoutine,
        handleToggleRoutineState
    };
}
