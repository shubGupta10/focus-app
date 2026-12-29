import { RoutineCard } from "../../features/routines/components/RoutineCard";
import { InfoSheet } from "@/components/InfoSheet";
import { RoutineEmptyState } from "../../features/routines/components/RoutineEmptyState";
import { RoutineEditorModal } from "../../features/routines/components/modals/RoutineEditorModal";
import { useTheme } from "@/contexts/ThemeContext";
import Ionicons from "@expo/vector-icons/Ionicons";
import { FlatList, Text, View } from "react-native";
import { SpringPressable } from "@/components/SpringPressable";
import { GlobalLoader } from "@/components/GlobalLoader";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRoutinesController } from "../../features/routines/hooks/useRoutinesController";
import { useTranslation } from "react-i18next";

export default function RoutinesTab() {
    const { t } = useTranslation();
    const { colors, activeStyle } = useTheme();
    const {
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
    } = useRoutinesController();

    return (
        <SafeAreaView className="flex-1 bg-background" style={activeStyle} edges={['top', 'left', 'right']}>
            <View className="flex-row items-center justify-between px-6 pt-5 pb-4">
                <View className="flex-1">
                    <View className="flex-row justify-between items-center gap-3">
                        <Text className="text-text font-black text-3xl tracking-tight">{t("routines.title")}</Text>
                        <InfoSheet
                            title={t("routines.infoTitle")}
                            description={t("routines.infoDescription")}
                        />
                    </View>
                    <Text className="text-textSecondary text-sm font-medium mt-0.5">
                        {routines.length === 0
                            ? t("routines.subtitleEmpty")
                            : t("routines.subtitleCount", {
                                active: routines.filter((r) => r.is_enabled).length,
                                total: routines.length,
                            })}
                    </Text>
                </View>
            </View>

            {engine.isSessionActive && (
                <View className="px-6 mb-4 mt-2">
                    <View className="bg-warningMuted border border-warning rounded-[24px] p-5 flex-row items-center">
                        <Ionicons name="lock-closed" size={20} color={colors.warning} style={{ marginRight: 16 }} />
                        <Text className="text-warning font-bold text-sm flex-1">
                            {engine.isStrictSession ? t("routines.lockedStrict") : t("routines.lockedActiveSession")}
                        </Text>
                    </View>
                </View>
            )}

            {isLoading ? (
                <View className="flex-1 items-center justify-center">
                    <GlobalLoader color={colors.accent} size="large" />
                </View>
            ) : routines.length === 0 ? (
                <RoutineEmptyState
                    disabled={engine.isSessionActive}
                    onCreateCustom={() => handleOpenCreate()}
                    onSelectTemplate={(template) => handleOpenCreate(template)}
                />
            ) : (
                <FlatList
                    data={routines}
                    keyExtractor={(item) => item.id.toString()}
                    showsVerticalScrollIndicator={false}
                    contentContainerStyle={{ paddingHorizontal: 24, paddingTop: 10, paddingBottom: 96 }}
                    ListHeaderComponent={
                        <Text className="text-accent font-bold text-[13px] mb-2.5 ml-2">
                            {t("routines.yourSchedules")}
                        </Text>
                    }
                    renderItem={({ item }) => (
                        <RoutineCard
                            routine={item}
                            disabled={engine.isSessionActive}
                            onToggle={(val) => handleToggleRoutineState(item.id, val)}
                            onPress={() => handleOpenEdit(item)}
                            onDelete={() => handleDeleteRoutine(item.id, item.name)}
                        />
                    )}
                />
            )}

            {!isLoading && routines.length > 0 && (
                <View className="absolute bottom-6 right-6">
                    <SpringPressable
                        animation="icon"
                        baseRadius={16}
                        pressedRadius={28}
                        onPress={() => handleOpenCreate()}
                        hapticMode="medium"
                        disabled={engine.isSessionActive}
                        className={`w-14 h-14 rounded-2xl bg-accent items-center justify-center shadow-lg ${engine.isSessionActive ? 'opacity-50' : ''}`}
                        style={{
                            elevation: 4,
                            shadowColor: "#000",
                            shadowOffset: { width: 0, height: 4 },
                            shadowOpacity: 0.25,
                            shadowRadius: 8,
                        }}
                        accessibilityRole="button"
                        accessibilityState={{ disabled: engine.isSessionActive }}
                        accessibilityLabel={t("routines.createFabA11y")}
                    >
                        <Ionicons name="add" size={28} color={colors.accentForeground} />
                    </SpringPressable>
                </View>
            )}

            <RoutineEditorModal
                visible={isModalVisible}
                onClose={() => setIsModalVisible(false)}
                onSave={handleSaveRoutine}
                routineToEdit={selectedRoutine}
            />
        </SafeAreaView>
    );
}
