import { SQLiteDatabase } from "expo-sqlite";

export async function migrateDbIfNeeded(db: SQLiteDatabase) {
    const DATABASE_VERSION = 11;

    await db.execAsync(
        `PRAGMA journal_mode = "TRUNCATE";
        PRAGMA synchronous = NORMAL;
        
        CREATE TABLE IF NOT EXISTS selected_apps (
            package_name TEXT PRIMARY KEY NOT NULL 
        );
        
        CREATE TABLE IF NOT EXISTS settings (
            key TEXT PRIMARY KEY NOT NULL,
            value TEXT NOT NULL
        );
        
        CREATE TABLE IF NOT EXISTS sessions (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            start_time INTEGER NOT NULL,
            end_time INTEGER NOT NULL,
            duration_seconds INTEGER NOT NULL,
            is_completed INTEGER NOT NULL,
            coins_earned INTEGER NOT NULL,
            is_strict INTEGER NOT NULL DEFAULT 0,
            session_date TEXT NOT NULL,
            created_at TEXT NOT NULL DEFAULT (datetime('now', 'localtime'))
        );

        CREATE TABLE IF NOT EXISTS shop_purchases (
         item_id TEXT PRIMARY KEY,
         purchased_at INTEGER NOT NULL
        );


        CREATE TABLE IF NOT EXISTS user_stats (
            id INTEGER PRIMARY KEY CHECK (id = 1),
            total_coins INTEGER NOT NULL DEFAULT 0,
            current_streak INTEGER NOT NULL DEFAULT 0,
            longest_streak INTEGER NOT NULL DEFAULT 0,
            last_active_date TEXT,
            total_focus_seconds INTEGER NOT NULL DEFAULT 0,
            streak_shields INTEGER NOT NULL DEFAULT 0,
            restorable_streak INTEGER NOT NULL DEFAULT 0,
            restorable_until INTEGER NOT NULL DEFAULT 0
        );

        CREATE TABLE IF NOT EXISTS streak_claims (
            milestone_id TEXT PRIMARY KEY,
            claimed_at INTEGER NOT NULL
        );

        CREATE TABLE IF NOT EXISTS routines (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          name TEXT NOT NULL,
          start_time TEXT NOT NULL,
          end_time TEXT NOT NULL,
          days_of_week TEXT NOT NULL,
          is_enabled INTEGER NOT NULL DEFAULT 1,
          is_strict INTEGER NOT NULL DEFAULT 0,
          blocked_apps TEXT NOT NULL DEFAULT '',
          created_at TEXT NOT NULL DEFAULT (datetime('now', 'localtime'))
        );

        CREATE TABLE IF NOT EXISTS blocked_attempts (
         id INTEGER PRIMARY KEY AUTOINCREMENT,
         package_name TEXT NOT NULL,
         timestamp INTEGER NOT NULL
        );

        CREATE TABLE IF NOT EXISTS notifications (
          id TEXT PRIMARY KEY,
          type TEXT NOT NULL,
          title TEXT NOT NULL,
          description TEXT NOT NULL,
          timestamp INTEGER NOT NULL,
          is_read INTEGER NOT NULL DEFAULT 0,
          action_label TEXT,
          action_url TEXT
        );

        -- Insert the default stats row if it doesn't exist
        INSERT OR IGNORE INTO user_stats (id, total_coins, current_streak, longest_streak)
        VALUES (1, 0, 0, 0);`
    );

    const versionResult = await db.getFirstAsync<{
        user_version: number
    }>("PRAGMA user_version");
    const currentVersion = versionResult?.user_version ?? 0;

    if (currentVersion < 4) {
        try {
            await db.execAsync("ALTER TABLE sessions ADD COLUMN is_strict INTEGER NOT NULL DEFAULT 0;");
        } catch (error: any) {
            if (!error.message.includes("duplicate column name")) {
                console.error("Migration v4 failed for sessions:", error);
            }
        }
    }

    if (currentVersion < 6) {
        await db.execAsync(`
            CREATE TABLE IF NOT EXISTS blocked_attempts (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                package_name TEXT NOT NULL,
                timestamp INTEGER NOT NULL
            );
        `);
    }

    if (currentVersion < 7) {
        await db.execAsync(
            ` CREATE TABLE IF NOT EXISTS shop_purchases (
                item_id TEXT PRIMARY KEY,
                purchased_at INTEGER NOT NULL
            );`
        );
    }

    if (currentVersion < 8) {
        try {
            await db.execAsync("ALTER TABLE routines ADD COLUMN blocked_apps TEXT NOT NULL DEFAULT '';");
        } catch (error: any) {
            if (!error.message.includes("duplicate column name")) {
                console.error("Migration v8 failed for routines:", error);
            }
        }
    }

    if (currentVersion < 9) {
        try {
            await db.execAsync(`
                CREATE TABLE IF NOT EXISTS notifications (
                id TEXT PRIMARY KEY,
                type TEXT NOT NULL,
                title TEXT NOT NULL,
                description TEXT NOT NULL,
                timestamp INTEGER NOT NULL,
                is_read INTEGER NOT NULL DEFAULT 0,
                action_label TEXT,
                action_url TEXT
                );
                 `);
        } catch (error: any) {
            if (!error.message.includes("duplicate column name")) {
                console.error("Migration v8 failed for routines:", error);
            }
        }
    }

    if (currentVersion < 10) {
        await db.execAsync(`
            CREATE TABLE IF NOT EXISTS streak_claims (
                milestone_id TEXT PRIMARY KEY,
                claimed_at INTEGER NOT NULL
            );
        `);
        try {
            await db.execAsync("ALTER TABLE user_stats ADD COLUMN streak_shields INTEGER NOT NULL DEFAULT 0;");
        } catch (error: any) {
            if (!error.message.includes("duplicate column name")) {
                console.error("Migration v10 failed for user_stats:", error);
            }
        }
    }

    if (currentVersion < 11) {
        for (const colSql of [
            "ALTER TABLE user_stats ADD COLUMN restorable_streak INTEGER NOT NULL DEFAULT 0;",
            "ALTER TABLE user_stats ADD COLUMN restorable_until INTEGER NOT NULL DEFAULT 0;",
        ]) {
            try {
                await db.execAsync(colSql);
            } catch (error: any) {
                if (!error.message.includes("duplicate column name")) {
                    console.error("Migration v11 failed for user_stats:", error);
                }
            }
        }
    }

    await db.execAsync(`PRAGMA user_version = ${DATABASE_VERSION}`);
}