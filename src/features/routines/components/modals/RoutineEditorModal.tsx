import { AnimatedPressable } from "@/components/AnimatedPressable";
import { Material3Switch } from "@/components/Material3Switch";
import { useTheme } from "@/contexts/ThemeContext";
import { Routine, RoutineInput } from "@/types/routine";
import Ionicons from "@expo/vector-icons/Ionicons";
import { useState } from "react";
import {
    Modal,
    ScrollView,
    Text,
    TextInput,
    View
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import FocusBlocker from "../../../../../modules/focus-blocker/src/FocusBlockerModule";
import { RoutineDaySelector } from "../RoutineDaySelector";
import { RoutineTimePickerCard } from "../RoutineTimePickerCard";
import { RoutineAppSelectionModal } from "./RoutineAppSelectionModal";
import { useTranslation } from "react-i18next";

interface RoutineEditorModalProps {
    visible: boolean;
    onClose: () => void;
    onSave: (input: RoutineInput) => void;
    routineToEdit?: Routine | null;
}

export function RoutineEditorModal({
    visible,
    onClose,
    onSave,
    routineToEdit
}: RoutineEditorModalProps) {
    return (
        <Modal visible={visible} animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
            {visible && (
                <RoutineEditorForm
                    key={routineToEdit?.id ?? "new"}
                    onClose={onClose}
                    onSave={onSave}
                    routineToEdit={routineToEdit}
                />
            )}
        </Modal>
    );
}

function RoutineEditorForm({
    onClose,
    onSave,
    routineToEdit
}: Omit<RoutineEditorModalProps, "visible">) {
    const { t } = useTranslation();
    const { colors, activeStyle } = useTheme();
    const presetNames = [
        t("routines.editor.presets.workday"),
        t("routines.editor.presets.study"),
        t("routines.editor.presets.evening"),
    ];

    const [initialStartH = "09", initialStartM = "00"] = routineToEdit ? routineToEdit.start_time.split(":") : [];
    const [initialEndH = "17", initialEndM = "00"] = routineToEdit ? routineToEdit.end_time.split(":") : [];

    const [name, setName] = useState(routineToEdit?.name ?? "");
    const [startHour, setStartHour] = useState(initialStartH || "09");
    const [startMinute, setStartMinute] = useState(initialStartM || "00");
    const [endHour, setEndHour] = useState(initialEndH || "17");
    const [endMinute, setEndMinute] = useState(initialEndM || "00");
    const [selectedDays, setSelectedDays] = useState<Set<number>>(
        () => new Set(routineToEdit ? routineToEdit.days_of_week.split(",").map(Number) : [1, 2, 3, 4, 5])
    );
    const [isStrict, setIsStrict] = useState(Boolean(routineToEdit?.is_strict));
    const [errorText, setErrorText] = useState("");
    const [selectedApps, setSelectedApps] = useState<string[]>(
        () => (routineToEdit?.blocked_apps ? routineToEdit.blocked_apps.split(",") : [])
    );
    const [isAppSelectionVisible, setIsAppSelectionVisible] = useState(false);

    const toggleDay = (day: number) => {
        setSelectedDays((prev) => {
            const next = new Set(prev);
            if (next.has(day)) {
                if (next.size > 1) {
                    next.delete(day);
                }
            } else {
                next.add(day);
            }
            return next;
        });
    };

    const handlePickTime = async (type: "start" | "end") => {
        const curH = parseInt(type === "start" ? startHour : endHour, 10) || 0;
        const curM = parseInt(type === "start" ? startMinute : endMinute, 10) || 0;
        try {
            const res = await FocusBlocker.showTimePicker(curH, curM, false);
            if (res) {
                const hStr = res.hour.toString().padStart(2, "0");
                const mStr = res.minute.toString().padStart(2, "0");
                if (type === "start") {
                    setStartHour(hStr);
                    setStartMinute(mStr);
                } else {
                    setEndHour(hStr);
                    setEndMinute(mStr);
                }
            }
        } catch {
        }
    };

    const handleSave = () => {
        if (!name.trim()) {
            setErrorText(t("routines.editor.errors.missingName"));
            return;
        }

        const startTime = `${startHour.padStart(2, "0")}:${startMinute.padStart(2, "0")}`;
        const endTime = `${endHour.padStart(2, "0")}:${endMinute.padStart(2, "0")}`;

        if (startTime === endTime) {
            setErrorText(t("routines.editor.errors.sameTime"));
            return;
        }

        if (selectedDays.size === 0) {
            setErrorText(t("routines.editor.errors.noDays"));
            return;
        }

        const daysOfWeek = Array.from(selectedDays).sort((a, b) => a - b).join(",");

        onSave({
            name: name.trim(),
            start_time: startTime,
            end_time: endTime,
            days_of_week: daysOfWeek,
            is_strict: isStrict,
            blocked_apps: selectedApps.join(","),
        });

        onClose();
    };

    const sH = parseInt(startHour, 10) || 0;
    const sM = parseInt(startMinute, 10) || 0;
    const eH = parseInt(endHour, 10) || 0;
    const eM = parseInt(endMinute, 10) || 0;
    const startTotal = sH * 60 + sM;
    const endTotal = eH * 60 + eM;
    const diffMins = endTotal > startTotal ? endTotal - startTotal : (24 * 60 - startTotal) + endTotal;
    const diffHours = Math.floor(diffMins / 60);
    const remainingMins = diffMins % 60;
    const durationLabel = diffHours > 0 && remainingMins > 0
        ? t("common.time.hoursMinutesShort", { hours: diffHours, minutes: remainingMins })
        : (diffHours > 0 ? t("common.time.hoursShort", { hours: diffHours }) : t("common.time.minutesShort", { minutes: remainingMins }));

    return (
        <>
            <SafeAreaView className="flex-1 bg-background" style={activeStyle}>
                <View className="flex-row items-center justify-between px-6 pt-5 pb-4">
                    <AnimatedPressable
                        onPress={onClose}
                        hitSlop={10}
                        scaleTo={0.88}
                        hapticMode="light"
                        className="w-10 h-10 rounded-full bg-surfaceElevated border border-border items-center justify-center"
                        accessibilityRole="button"
                        accessibilityLabel={t("routines.editor.closeA11y")}
                    >
                        <Ionicons name="close" size={20} color={colors.textSecondary} />
                    </AnimatedPressable>
                    <Text className="text-text font-black text-lg">
                        {routineToEdit ? t("routines.editor.editTitle") : t("routines.editor.newTitle")}
                    </Text>
                    <AnimatedPressable
                        onPress={handleSave}
                        scaleTo={0.92}
                        hapticMode="light"
                        className="bg-accent px-5 py-2 rounded-full"
                        style={{ elevation: 1 }}
                        accessibilityRole="button"
                        accessibilityLabel={t("routines.editor.saveA11y")}
                    >
                        <Text className="text-accentForeground font-bold text-xs uppercase tracking-wider">
                            {t("common.actions.save")}
                        </Text>
                    </AnimatedPressable>
                </View>

                <ScrollView className="flex-1 px-6 pt-4" contentContainerStyle={{ paddingBottom: 40 }} showsVerticalScrollIndicator={false}>
                    {errorText ? (
                        <View className="bg-warningMuted rounded-2xl p-4 mb-5">
                            <Text className="text-warning text-xs font-bold">{errorText}</Text>
                        </View>
                    ) : null}

                    <View className="mb-7">
                        <Text className="text-textSecondary text-xs font-bold uppercase tracking-wider mb-2.5 px-1">
                            {t("routines.editor.nameLabel")}
                        </Text>
                        <TextInput
                            value={name}
                            onChangeText={(txt) => {
                                setName(txt);
                                setErrorText("");
                            }}
                            placeholder={t("routines.editor.namePlaceholder")}
                            placeholderTextColor={colors.textMuted}
                            className="bg-surfaceElevated border border-border rounded-2xl px-5 py-4 text-text font-bold text-base mb-3"
                        />

                        <View className="flex-row flex-wrap gap-2 px-1">
                            {presetNames.map((preset) => {
                                const isSelected = name.trim() === preset;
                                return (
                                    <AnimatedPressable
                                        key={preset}
                                        onPress={() => setName(preset)}
                                        scaleTo={0.94}
                                        hapticMode="light"
                                        className={`px-4 py-2 rounded-full ${isSelected
                                                ? "bg-accent"
                                                : "bg-surfaceElevated border border-border"
                                            }`}
                                        accessibilityRole="button"
                                        accessibilityLabel={t("routines.editor.setPresetA11y", { preset })}
                                    >
                                        <Text
                                            className={`text-xs ${isSelected
                                                    ? "text-accentForeground font-bold"
                                                    : "text-textSecondary font-semibold"
                                                }`}
                                        >
                                            {preset}
                                        </Text>
                                    </AnimatedPressable>
                                );
                            })}
                        </View>
                    </View>

                    <RoutineTimePickerCard
                        startTime={`${startHour}:${startMinute}`}
                        endTime={`${endHour}:${endMinute}`}
                        durationLabel={durationLabel}
                        isNextDay={endTotal < startTotal}
                        onSelectStartTime={() => handlePickTime("start")}
                        onSelectEndTime={() => handlePickTime("end")}
                    />

                    <RoutineDaySelector
                        selectedDays={selectedDays}
                        onToggleDay={toggleDay}
                    />

                    <View
                        className="bg-surfaceElevated border border-border rounded-3xl p-5 flex-row items-center justify-between mb-8"
                        style={{
                            elevation: 2,
                            shadowColor: "#000",
                            shadowOffset: { width: 0, height: 4 },
                            shadowOpacity: 0.06,
                            shadowRadius: 10,
                        }}
                    >
                        <View className="flex-1 pr-4">
                            <View className="flex-row items-center mb-1">
                                <Text className="text-text font-bold text-base mr-2">{t("routines.editor.strictTitle")}</Text>
                                <View className="bg-accent px-2 py-0.5 rounded-md">
                                    <Text className="text-accentForeground text-[10px] font-bold uppercase">{t("routines.editor.strictBadge")}</Text>
                                </View>
                            </View>
                            <Text className="text-textSecondary text-xs leading-4">
                                {t("routines.editor.strictDescription")}
                            </Text>
                        </View>
                        <Material3Switch value={isStrict} onValueChange={setIsStrict} />
                    </View>

                    <AnimatedPressable
                        onPress={() => setIsAppSelectionVisible(true)}
                        scaleTo={0.98}
                        hapticMode="light"
                        className="bg-surfaceElevated border border-border rounded-3xl p-5 flex-row items-center justify-between mb-3"
                        style={{
                            elevation: 2,
                            shadowColor: "#000",
                            shadowOffset: { width: 0, height: 4 },
                            shadowOpacity: 0.06,
                            shadowRadius: 10,
                        }}
                    >
                        <View className="flex-row items-center flex-1">
                            <View className="w-10 h-10 rounded-full bg-accentMuted items-center justify-center mr-3">
                                <Ionicons name="apps" size={20} color={colors.accent} />
                            </View>

                            <View>
                                <Text className="text-text font-bold text-base mb-0.5">
                                    {t("routines.editor.appsToBlock")}
                                </Text>
                                <Text className="text-textSecondary text-xs">
                                    {selectedApps.length > 0
                                        ? t("routines.editor.customAppsSelected", { count: selectedApps.length })
                                        : t("routines.editor.usingGlobalBlocklist")}
                                </Text>
                            </View>
                        </View>
                        <Ionicons name="chevron-forward" size={20} color={colors.textSecondary} />
                    </AnimatedPressable>
                </ScrollView>
            </SafeAreaView>
            <RoutineAppSelectionModal
                visible={isAppSelectionVisible}
                initialSelectedApps={selectedApps}
                onClose={() => setIsAppSelectionVisible(false)}
                onSave={(apps) => {
                    setSelectedApps(apps);
                    setIsAppSelectionVisible(false)
                }}
            />
        </>
    );
}
