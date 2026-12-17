import { init as initAptabase, trackEvent, trackError } from "@aptabase/react-native";
import Constants from "expo-constants";
import AsyncStorage from "@react-native-async-storage/async-storage";

export type MinutesBucket = "<=5" | "6-15" | "16-30" | "31-60" | "61-120" | ">120";
export type StreakBucket = "0" | "1" | "2-6" | "7-29" | "30-99" | "100+";
export type PercentBucket = "0-25" | "26-50" | "51-75" | "76-99" | "100";
export type CountBucket = "0" | "1-2" | "3-5" | "6-10" | ">10";
export type DaysBucket = "0-1" | "2-3" | "4-7" | "8-30" | ">30";

export function bucketMinutes(minutes: number): MinutesBucket {
  if (minutes <= 5) return "<=5";
  if (minutes <= 15) return "6-15";
  if (minutes <= 30) return "16-30";
  if (minutes <= 60) return "31-60";
  if (minutes <= 120) return "61-120";
  return ">120";
}

export function bucketStreak(streak: number): StreakBucket {
  if (streak <= 0) return "0";
  if (streak === 1) return "1";
  if (streak <= 6) return "2-6";
  if (streak <= 29) return "7-29";
  if (streak <= 99) return "30-99";
  return "100+";
}

export function bucketPercent(percent: number): PercentBucket {
  if (percent < 26) return "0-25";
  if (percent < 51) return "26-50";
  if (percent < 76) return "51-75";
  if (percent < 100) return "76-99";
  return "100";
}

export function bucketCount(count: number): CountBucket {
  if (count <= 0) return "0";
  if (count <= 2) return "1-2";
  if (count <= 5) return "3-5";
  if (count <= 10) return "6-10";
  return ">10";
}

export function bucketDays(days: number): DaysBucket {
  if (days <= 1) return "0-1";
  if (days <= 3) return "2-3";
  if (days <= 7) return "4-7";
  if (days <= 30) return "8-30";
  return ">30";
}

export type AnalyticsEvents = {

  app_started: undefined;

  onboarding_step_viewed: { step: number };
  onboarding_completed: { selected_apps_count: number };

  session_started: { duration_minutes: number; is_strict?: boolean };
  session_completed: {
    duration_minutes: number;
    target_minutes?: number;
    completion_pct_bucket?: PercentBucket;
    is_strict?: boolean;
    coins_earned?: number;
    blocks_count_bucket?: CountBucket;
    streak_bucket?: StreakBucket;
  };
  session_cancelled: {
    elapsed_minutes: number;
    target_minutes?: number;
    elapsed_pct_bucket?: PercentBucket;
    is_strict?: boolean;
    reason?: string;
  };

  streak_broken: {
    previous_bucket: StreakBucket;
    days_since_bucket: DaysBucket;
    had_restore_window: boolean;
  };
  streak_shield_used: { streak_bucket: StreakBucket };
  streak_milestone_claimed: { milestone: number };

  routine_created: {
    window_minutes_bucket: MinutesBucket;
    days_bucket: CountBucket;
    is_strict: boolean;
    app_count_bucket: CountBucket;
    from_template: boolean;
  };
  routine_updated: {
    window_minutes_bucket: MinutesBucket;
    is_strict: boolean;
    apps_changed: boolean;
  };
  routine_deleted: { age_days_bucket?: DaysBucket };
  routine_toggled: { enabled: boolean; reason?: "permission_missing" };

  theme_purchased: { item_id: string; item_type: "theme" | "animation"; cost: number };
  theme_equipped: { item_id: string; item_type: "theme" | "animation" };
};

let isInitialized = false;

let isAnalyticsEnabled = true;

let initPromise: Promise<void> | null = null;

type QueuedEvent = {
  event: string;
  properties?: Record<string, string | number | boolean>;
};

let pendingEvents: QueuedEvent[] = [];

export async function setAnalyticsEnabled(enabled: boolean) {
  isAnalyticsEnabled = enabled;
  await AsyncStorage.setItem("analytics_enabled", enabled ? "true" : "false");

  if (enabled) {
    await initAnalytics();
  }
}

export async function getAnalyticsEnabled(): Promise<boolean> {
  const val = await AsyncStorage.getItem("analytics_enabled");
  if (val !== null) {
    isAnalyticsEnabled = val === "true";
  }
  return isAnalyticsEnabled;
}

export function initAnalytics(): Promise<void> {
  if (isInitialized) return Promise.resolve();
  if (initPromise) return initPromise;

  initPromise = (async () => {
    try {
      const enabled = await getAnalyticsEnabled();
      if (!enabled) {
        pendingEvents = [];
        return;
      }

      const appKey = process.env.EXPO_PUBLIC_APTABASE_APP_KEY;
      if (!appKey) {
        pendingEvents = [];
        if (__DEV__) {
          console.log("Analytics: No EXPO_PUBLIC_APTABASE_APP_KEY found in environment.");
        }
        return;
      }

      const appVersion = Constants.expoConfig?.version ?? "1.3.0";

      initAptabase(appKey, {
        appVersion,
      });

      isInitialized = true;

      const queued = pendingEvents;
      pendingEvents = [];
      for (const { event, properties } of queued) {
        try {
          trackEvent(event, properties);
        } catch {

        }
      }
    } catch (error) {
      pendingEvents = [];
      if (__DEV__) {
        console.warn("Analytics: Failed to initialize", error);
      }
    }
  })().finally(() => {
    initPromise = null;
  });

  return initPromise;
}

export const analytics = {
  track<T extends keyof AnalyticsEvents>(
    event: T,
    ...[properties]: AnalyticsEvents[T] extends undefined ? [] : [AnalyticsEvents[T]]
  ) {
    if (!isAnalyticsEnabled) return;

    if (__DEV__) {
      console.log(`Analytics: Tracked: "${event}"`, properties ?? {});
    }

    if (!isInitialized) {
      if (initPromise && pendingEvents.length < 50) {
        pendingEvents.push({
          event,
          properties: properties as Record<string, string | number | boolean> | undefined,
        });
      }
      return;
    }

    try {
      trackEvent(event, properties as Record<string, string | number | boolean>);
    } catch {

    }
  },

  error(error: unknown) {
    if (!isAnalyticsEnabled) return;

    if (__DEV__) {
      console.warn("Analytics: Handled error:", error);
    }

    if (!isInitialized) return;

    try {
      trackError(error);
    } catch {

    }
  },
};



export function parseGitHubReleaseBody(body: string): string[] {
  if (!body) return [];

  return body
    .split("\n")
    .map(line => line.trim())
    .filter(line => line.startsWith("*") || line.startsWith("-"))
    .map(line => line.replace(/^[-*]\s*/, "").replace(/[*`_]/g, "").trim())
    .filter(line =>
      line.length > 0 &&
      !line.toLowerCase().includes("full changelog") &&
      !line.toLowerCase().includes("merge pull request")
    )
    .slice(0, 5);
}
