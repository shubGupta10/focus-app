import { useToast } from "@/contexts/ToastContext";
import { useFocusEngine } from "@/hooks/useFocusEngine";
import { useRoutine } from "@/hooks/useRoutines";
import { Routine, RoutineInput } from "@/types/routine";
import { useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import { Alert } from "react-native";
import FocusBlocker from "../../../../modules/focus-blocker/src/FocusBlockerModule";
import { StarterTemplate } from "../components/RoutineEmptyState";
import { analytics } from "@/utils/analytics";
import i18n from "@/i18n";

export function useRoutinesController() {
    const engine = useFocusEngine();
    const {
        routines,
        isLoading,
        loadRoutines,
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
            loadRoutines();
        }, [loadRoutines])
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
        if (selectedRoutine && selectedRoutine.id > 0) {
            await editRoutine(selectedRoutine.id, input);
            showToast(i18n.t("routines.toasts.updated", { name: input.name }));
        } else {
            await addRoutine(input);
            showToast(i18n.t("routines.toasts.created", { name: input.name }));
            analytics.track("routine_created", {
                has_repeat: Boolean(input.days_of_week && input.days_of_week.length > 0)
            });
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
                        removeRoutine(id)
                    }
                }
            ]
        );
    }, [engine.isSessionActive, removeRoutine, showToast]);

    const handleToggleRoutineState = useCallback((id: number, val: boolean) => {
        if (engine.isSessionActive) return;
        if (val && !checkExactAlarm()) return;
        toggleRoutineState(id, val);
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
