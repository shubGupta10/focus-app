import { createRoutine, deleteRoutine, getRoutines, toggleRoutine, updateRoutine } from "@/features/routines/db/routineRepository";
import { useAppStore } from "@/store/useAppStore";
import { Routine, RoutineInput } from "@/types/routine";
import { calculateNextTrigger, getRoutineDurationMinutes } from "@/utils/routineScheduler";
import { useSQLiteContext } from "expo-sqlite";
import { useCallback, useEffect, useMemo, useState } from "react";
import FocusBlocker from "../../modules/focus-blocker/src/FocusBlockerModule";
import { notifyEngineListeners } from "./useFocusEngine";

function filterInstalledRoutineApps(data: Routine[]): Routine[] {
    const installedPackages = new Set(
        useAppStore.getState().installedApps.map((a) => a.packageName)
    );

    return data.map((routine) => {
        if (!routine.blocked_apps || installedPackages.size === 0) {
            return routine;
        }
        const valid = routine.blocked_apps
            .split(",")
            .filter((pkg) => installedPackages.has(pkg));
        return {
            ...routine,
            blocked_apps: valid.join(",")
        };
    });
}

async function syncAlarmForRoutine(routine: Routine): Promise<boolean> {
    if (routine.is_enabled) {
        try {
            const trigger = calculateNextTrigger(routine);
            if (!trigger) return false;

            const durationMinutes = getRoutineDurationMinutes(routine.start_time, routine.end_time);
            if (!Number.isFinite(durationMinutes) || durationMinutes <= 0 || durationMinutes >= 24 * 60) {
                return false;
            }

            const apps = routine.blocked_apps && routine.blocked_apps.trim().length > 0
                ? routine.blocked_apps.split(",")
                : [];

            return FocusBlocker.scheduleRoutineAlarm(
                routine.id,
                trigger,
                durationMinutes * 60 * 1000,
                Boolean(routine.is_strict),
                apps,
                routine.days_of_week,
                routine.start_time,
                routine.end_time
            ) === true;
        } catch (error) {
            console.error(`Failed to schedule routine alarm for id=${routine.id}:`, error);
            return false;
        }
    }

    FocusBlocker.cancelRoutineAlarm(routine.id);
    return true;
}

export function useRoutine() {
    const db = useSQLiteContext();
    const [routines, setRoutines] = useState<Routine[]>([]);
    const [isLoading, setIsLoading] = useState(true);

    const loadRoutines = useCallback(async () => {
        setIsLoading(true);
        const data = await getRoutines(db);
        setRoutines(filterInstalledRoutineApps(data));
        setIsLoading(false);
    }, [db]);

    const resyncRoutineAlarms = useCallback(async () => {
        const data = await getRoutines(db);
        let failed = 0;

        for (const routine of data) {
            try {
                const scheduled = await syncAlarmForRoutine(routine);
                if (routine.is_enabled && !scheduled) {
                    failed++;
                }
            } catch (error) {
                console.error(`Failed to schedule routine alarm for id=${routine.id}:`, error);
                if (routine.is_enabled) {
                    failed++;
                }
            }
        }

        return { failed };
    }, [db]);

    useEffect(() => {
        let cancelled = false;
        getRoutines(db).then((data) => {
            if (cancelled) return;
            setRoutines(filterInstalledRoutineApps(data));
            setIsLoading(false);
        });
        return () => {
            cancelled = true;
        };
    }, [db]);

    const addRoutine = async (input: RoutineInput) => {
        const id = await createRoutine(db, input);
        const newRoutine: Routine = {
            id,
            name: input.name,
            start_time: input.start_time,
            end_time: input.end_time,
            days_of_week: input.days_of_week,
            is_enabled: 1,
            is_strict: input.is_strict ? 1 : 0,
            blocked_apps: input.blocked_apps || "",
            created_at: new Date().toISOString()
        }
        const alarmScheduled = await syncAlarmForRoutine(newRoutine);
        await loadRoutines();
        notifyEngineListeners();
        return alarmScheduled;
    }

    const editRoutine = async (id: number, input: RoutineInput) => {
        await updateRoutine(db, id, input);
        const updatedRoutine: Routine = {
            id,
            name: input.name,
            start_time: input.start_time,
            end_time: input.end_time,
            days_of_week: input.days_of_week,
            is_enabled: 1,
            is_strict: input.is_strict ? 1 : 0,
            blocked_apps: input.blocked_apps || "",
            created_at: ""
        };
        FocusBlocker.cancelRoutineAlarm(id);
        const alarmScheduled = await syncAlarmForRoutine(updatedRoutine);
        await loadRoutines();
        notifyEngineListeners();
        return alarmScheduled;
    };

    const toggleRoutineState = async (id: number, isEnabled: boolean) => {
        await toggleRoutine(db, id, isEnabled);
        const existing = routines.find((r) => r.id === id);
        const alarmScheduled = existing
            ? await syncAlarmForRoutine({ ...existing, is_enabled: isEnabled ? 1 : 0 })
            : true;
        setRoutines((prev) =>
            prev.map((r) => (r.id === id ? { ...r, is_enabled: isEnabled ? 1 : 0 } : r))
        );
        notifyEngineListeners();
        return alarmScheduled;
    };

    const removeRoutine = async (id: number) => {
        FocusBlocker.cancelRoutineAlarm(id);
        await deleteRoutine(db, id);
        setRoutines((prev) => prev.filter((r) => r.id !== id));
        notifyEngineListeners();
    };

    const nextUpcoming = useMemo(() => {
        let earliestRoutine: Routine | null = null;
        let earliestTimestamp: number | null = null;
        for (const routine of routines) {
            if (!routine.is_enabled) continue;
            const trigger = calculateNextTrigger(routine);
            if (trigger) {
                if (!earliestTimestamp || trigger < earliestTimestamp) {
                    earliestTimestamp = trigger;
                    earliestRoutine = routine;
                }
            }
        }
        return {
            routine: earliestRoutine,
            timestamp: earliestTimestamp
        };
    }, [routines]);


    return {
        routines,
        isLoading,
        loadRoutines,
        resyncRoutineAlarms,
        addRoutine,
        editRoutine,
        toggleRoutineState,
        removeRoutine,
        nextUpcomingRoutine: nextUpcoming.routine,
        nextUpcomingTrigger: nextUpcoming.timestamp
    }

}