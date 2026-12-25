import { requireOptionalNativeModule } from 'expo-modules-core';

export type AppInfo = {
  name: string;
  packageName: string;
  icon: string;
};

export type TimePickerResult = {
  hour: number;
  minute: number;
} | null;

export type AddTileResult = "added" | "already_added" | "unavailable" | "failed";

export type ActiveSessionInfo = {
  isActive: boolean;
  startTime: number;
  endTime: number;
  isStrict: boolean;
  breakEndTime?: number;
  breaksRemaining?: number;
  totalBreakMs?: number;
  origin?: "app" | "routine" | "tile" | string;
  targetDurationMs?: number;
} | null;

export type CompletedSessionInfo = {
  durationSeconds: number;
  isStrict: boolean;
  endTime: number;
  startTime?: number;
  targetDurationMs?: number;
} | null;

export type DynamicPalette = {
  accent: string;
  accentMuted: string;
  lightAccent?: string;
  lightAccentMuted?: string;
  darkAccent?: string;
  darkAccentMuted?: string;
  lightBackground: string;
  lightSurface: string;
  lightSurfaceElevated?: string;
  lightBorder: string;
  darkBackground: string;
  darkSurface: string;
  darkSurfaceElevated?: string;
  darkBorder: string;
};

export declare class FocusBlockerModule {
  hasUsagePermission(): boolean;
  requestUsagePermission(): void;
  hasOverlayPermission(): boolean;
  requestOverlayPermission(): void;
  hasBatteryPermission(): boolean;
  requestBatteryPermission(): void;
  hasExactAlarmPermission(): boolean;
  requestExactAlarmPermission(): void;
  hasNotificationListenerPermission(): boolean;
  requestNotificationListenerPermission(): void;
  setSilenceNotifications(enabled: boolean): void;

  startService(customBlockedApps: string[], durationMs: number, isStrict?: boolean, silenceNotification?: boolean): Promise<string>;
  stopService(): Promise<string>;
  getActiveSession(): ActiveSessionInfo;
  startBreak(durationMinutes: number): void;
  endBreak(): void;
  getAvailableBreaks(): number[];
  getPendingCompletedSession(): Promise<CompletedSessionInfo>;
  clearCompletedSession(): Promise<void>;
  claimCompletedSession(): Promise<CompletedSessionInfo>;
  goHome(): void;

  getInstalledApps(): Promise<AppInfo[]>;
  updateGlobalBlocklist(apps: string[]): void;
  scheduleRoutineAlarm(
    routineId: number,
    triggerAtMillis: number,
    durationMs: number,
    isStrict: boolean,
    blockedApps: string[],
    daysOfWeek: string,
    startTime: string,
    endTime: string
  ): boolean;
  cancelRoutineAlarm(routineId: number): void;
  showTimePicker(initialHour: number, initialMinute: number, is24Hour?: boolean): Promise<TimePickerResult>;
  sendNotification(title: string, message: string, route?: string): void;
  isDynamicColorSupported(): boolean;
  getDynamicColors(): DynamicPalette | null;
  syncWidgetState(snapshotJson: string): void;
  refreshWidgets(): void;
  setStreakReminderEnabled?(enabled: boolean, hour: number, minute: number): void;
  setDefaultTimerMinutes?(minutes: number): void;
  getTileDurationMinutes?(): number;
  setTileDurationMinutes?(minutes: number): void;
  getTileStrictMode?(): boolean;
  setTileStrictMode?(enabled: boolean): void;
  requestAddTile?(): Promise<AddTileResult>;
}

export default requireOptionalNativeModule<FocusBlockerModule>('FocusBlocker') ?? ({} as FocusBlockerModule);
