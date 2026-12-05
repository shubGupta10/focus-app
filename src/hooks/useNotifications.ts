import { SQLiteDatabase, useSQLiteContext } from "expo-sqlite";
import { useCallback, useEffect, useState } from "react";

export type NotificationType = "update" | "milestone" | "session" | "defense";

export interface NotificationItem {
    id: string;
    type: NotificationType;
    title: string;
    description: string;
    timestamp: number;
    is_read: number;
    action_label?: string | null;
    action_url?: string | null;
}
export interface GroupedNotifications {
    today: NotificationItem[];
    yesterday: NotificationItem[];
    earlier: NotificationItem[];
}

const notificationListeners = new Set<() => void>();

export function notifyNotificationChange() {
    notificationListeners.forEach((listener) => {
        try {
            listener();
        } catch (e) {
            console.error(e);
        }
    });
}

export async function addNotification(
    db: SQLiteDatabase,
    notification: Omit<NotificationItem, "is_read">
) {
    try {
        await db.runAsync(
            `INSERT OR IGNORE INTO notifications (id, type, title, description, timestamp, is_read, action_label, action_url)
             VALUES (?, ?, ?, ?, ?, 0, ?, ?)`,
            [
                notification.id,
                notification.type,
                notification.title,
                notification.description,
                notification.timestamp,
                notification.action_label ?? null,
                notification.action_url ?? null,
            ]
        );

        notifyNotificationChange();
    } catch (error) {
        console.error("Failed to add notification:", error);
    }
}

export function useNotification() {
    const db = useSQLiteContext();
    const [notifications, setNotifications] = useState<NotificationItem[]>([])
    const [isLoading, setIsLoading] = useState(true);

    const fetchNotifications = useCallback(async () => {
        try {
            return await db.getAllAsync<NotificationItem>(`
                 SELECT * FROM notifications ORDER BY timestamp DESC
                `);
        } catch (error) {
            console.error("Failed to load notifications:", error);
            return null;
        }
    }, [db]);

    const loadNotification = useCallback(async () => {
        const rows = await fetchNotifications();
        if (rows) {
            setNotifications(rows);
        }
        setIsLoading(false);
    }, [fetchNotifications]);

    useEffect(() => {
        let cancelled = false;
        fetchNotifications().then((rows) => {
            if (cancelled) return;
            if (rows) {
                setNotifications(rows);
            }
            setIsLoading(false);
        });
        const listener = () => {
            void loadNotification();
        };
        notificationListeners.add(listener);
        return () => {
            cancelled = true;
            notificationListeners.delete(listener);
        };
    }, [fetchNotifications, loadNotification]);

    const markAllAsRead = useCallback(async () => {
        try {
            await db.runAsync(
                `UPDATE notifications SET is_read = 1 WHERE is_read = 0`);
            setNotifications((prev) => prev.map((n) => ({ ...n, is_read: 1 })));
            notifyNotificationChange();
        } catch (error) {
            console.error("Failed to mark all as read:", error);
        }
    }, [db]);

    const clearAll = useCallback(async () => {
        try {
            await db.runAsync(`DELETE FROM notifications`);
            setNotifications([]);
            notifyNotificationChange();
        } catch (error) {
            console.error("Failed to clear notifications:", error);
        }
    }, [db]);

    const now = new Date();
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
    const startOfYesterday = startOfToday - 86400000;
    const grouped: GroupedNotifications = {
        today: [],
        yesterday: [],
        earlier: [],
    };

    for (const item of notifications) {
        if (item.timestamp >= startOfToday) {
            grouped.today.push(item);
        } else if (item.timestamp >= startOfYesterday) {
            grouped.yesterday.push(item);
        } else {
            grouped.earlier.push(item);
        }
    }
    const unreadCount = notifications.filter((n) => n.is_read === 0).length;
    const hasUnread = notifications.some((n) => n.is_read === 0);

    return {
        notifications,
        grouped,
        hasUnread,
        unreadCount,
        isLoading,
        markAllAsRead,
        clearAll,
        refresh: loadNotification,
    }
}