export type StreakMilestone =
    | {
        id: string;
        days: number;
        type: "coins";
        amount: number;
        title: string;
        subtitle: string;
    }
    | {
        id: string;
        days: number;
        type: "shield";
        title: string;
        subtitle: string;
    }
    | {
        id: string;
        days: number;
        type: "animation";
        itemId: string;
        title: string;
        subtitle: string;
    };

export const STREAK_MILESTONES: StreakMilestone[] = [
    {
        id: "streak_7d",
        days: 7,
        type: "coins",
        amount: 300,
        title: "+300 coins",
        subtitle: "Added to your balance",
    },
    {
        id: "streak_14d",
        days: 14,
        type: "shield",
        title: "Streak shield",
        subtitle: "Restores a missed streak within 7 days",
    },
    {
        id: "streak_21d",
        days: 21,
        type: "coins",
        amount: 750,
        title: "+750 coins",
        subtitle: "Added to your balance",
    },
    {
        id: "streak_30d",
        days: 30,
        type: "animation",
        itemId: "animation_prismatic_core",
        title: "Prismatic Core",
        subtitle: "Orb animation unlocked for free",
    },
    {
        id: "streak_40d",
        days: 40,
        type: "shield",
        title: "Streak shield",
        subtitle: "Restores a missed streak within 7 days",
    },
    {
        id: "streak_50d",
        days: 50,
        type: "coins",
        amount: 1500,
        title: "+1,500 coins",
        subtitle: "Added to your balance",
    },
    {
        id: "streak_60d",
        days: 60,
        type: "animation",
        itemId: "animation_zen_ripples",
        title: "Zen Ripples",
        subtitle: "Orb animation unlocked for free",
    },
    {
        id: "streak_80d",
        days: 80,
        type: "shield",
        title: "Streak shield",
        subtitle: "Restores a missed streak within 7 days",
    },
    {
        id: "streak_100d",
        days: 100,
        type: "animation",
        itemId: "animation_helix_orbit",
        title: "Helix Orbit",
        subtitle: "Orb animation unlocked for free",
    },
    {
        id: "streak_125d",
        days: 125,
        type: "coins",
        amount: 2500,
        title: "+2,500 coins",
        subtitle: "Added to your balance",
    },
    {
        id: "streak_150d",
        days: 150,
        type: "shield",
        title: "Streak shield",
        subtitle: "Restores a missed streak within 7 days",
    },
    {
        id: "streak_175d",
        days: 175,
        type: "animation",
        itemId: "animation_waveform_pulse",
        title: "Waveform Pulse",
        subtitle: "Orb animation unlocked for free",
    },
    {
        id: "streak_200d",
        days: 200,
        type: "coins",
        amount: 4000,
        title: "+4,000 coins",
        subtitle: "Added to your balance",
    },
    {
        id: "streak_250d",
        days: 250,
        type: "shield",
        title: "Streak shield",
        subtitle: "Restores a missed streak within 7 days",
    },
    {
        id: "streak_300d",
        days: 300,
        type: "animation",
        itemId: "animation_eclipse",
        title: "Eclipse",
        subtitle: "Orb animation unlocked for free",
    },
    {
        id: "streak_365d",
        days: 365,
        type: "coins",
        amount: 10000,
        title: "+10,000 coins",
        subtitle: "1-year focus milestone reward",
    },
];
