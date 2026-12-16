import Ionicons from "@expo/vector-icons/Ionicons";

export type ShopItem = {
    id: string;
    name: string;
    description: string;
    cost: number;
    type: 'theme' | 'animation';
    themeValue: string;
    icon: keyof typeof Ionicons.glyphMap;
    hexColor?: string;
    addedAt?: string;
}

export const NEW_SHOP_ITEM_DAYS = 14;
const DAY_MS = 86400000;

export function getShopItemAddedTime(item: ShopItem): number | null {
    if (!item.addedAt) return null;
    const time = new Date(`${item.addedAt}T00:00:00`).getTime();
    return Number.isFinite(time) ? time : null;
}

export function isNewShopItem(item: ShopItem, now: number = Date.now()): boolean {
    const addedTime = getShopItemAddedTime(item);
    if (addedTime === null) return false;
    const age = now - addedTime;
    return age >= 0 && age <= NEW_SHOP_ITEM_DAYS * DAY_MS;
}


export const SHOP_CATALOG: ShopItem[] = [
    {
        id: "theme_default",
        name: "Classic Blue",
        description: "The original Lockout blue aesthetic.",
        cost: 0,
        type: "theme",
        themeValue: "default",
        icon: "color-palette-outline",
        hexColor: "#416180",
    },
    {
        id: "theme_ocean",
        name: "Deep Ocean",
        description: "A serene, deep blue gradient for intense focus",
        cost: 1000,
        type: "theme",
        themeValue: "ocean",
        icon: "water-outline",
        hexColor: "#0ea5e9",
    },
    {
        id: "theme_forest",
        name: "Forest Zen",
        description: "Earthy green tones to ground your mind.",
        cost: 1000,
        type: "theme",
        themeValue: "forest",
        icon: "leaf-outline",
        hexColor: "#22c55e",
    },
    {
        id: "theme_sunset",
        name: "Golden Sunset",
        description: "Warm, energetic colors for productive evenings.",
        cost: 3000,
        type: "theme",
        themeValue: "sunset",
        icon: "sunny-outline",
        hexColor: "#f97316",
    },
    {
        id: "theme_crimson",
        name: "Crimson Focus",
        description: "An intense, high-energy crimson for deep work.",
        cost: 2000,
        type: "theme",
        themeValue: "crimson",
        icon: "flame-outline",
        hexColor: "#e11d48",
    },
    {
        id: "theme_monochrome",
        name: "Monochrome Minimal",
        description: "A sleek, distraction-free grayscale aesthetic.",
        cost: 6000,
        type: "theme",
        themeValue: "monochrome",
        icon: "contrast-outline",
        hexColor: "#64748b",
    },
    {
        id: "theme_cyberpunk",
        name: "Neon Cyberpunk",
        description: "A vibrant, high-contrast neon magenta.",
        cost: 6000,
        type: "theme",
        themeValue: "cyberpunk",
        icon: "flash-outline",
        hexColor: "#d946ef",
    },
    {
        id: "animation_solar",
        name: "Solar System",
        description: "The default orbiting planetary rings.",
        cost: 0,
        type: "animation",
        themeValue: "solar",
        icon: "planet-outline",
    },
    {
        id: "animation_classic",
        name: "Classic Progress",
        description: "A clean, minimalist circular progress ring.",
        cost: 4000,
        type: "animation",
        themeValue: "classic",
        icon: "radio-button-on-outline",
    },
    {
        id: "animation_prismatic_core",
        name: "Prismatic Core",
        description: "Shifting geometric facets that rotate slowly to center your mind.",
        cost: 6000,
        type: "animation",
        themeValue: "prismatic_core",
        icon: "cube-outline",
    },
    {
        id: "animation_zen_ripples",
        name: "Zen Ripples",
        description: "Endless outward expanding rings for a deeply meditative state.",
        cost: 7000,
        type: "animation",
        themeValue: "zen_ripples",
        icon: "water-outline",
    },
    {
        id: "animation_eclipse",
        name: "Eclipse",
        description: "A breathtaking high-contrast solar eclipse. True stillness.",
        cost: 10000,
        type: "animation",
        themeValue: "eclipse",
        icon: "moon-outline",
    },

    {
        id: "animation_particle_drift",
        name: "Particle Drift",
        description: "Ambient floating particles for a calm, meditative atmosphere.",
        cost: 5000,
        type: "animation",
        themeValue: "particle_drift",
        icon: "sparkles-outline",
    },
    {
        id: "animation_constellation",
        name: "Constellation",
        description: "A starfield that shimmers quietly around your focus orb.",
        cost: 5000,
        type: "animation",
        themeValue: "constellation",
        icon: "star-outline",
    },
    {
        id: "animation_waveform_pulse",
        name: "Waveform Pulse",
        description: "Rhythmic bars that pulse like a calm heartbeat.",
        cost: 9000,
        type: "animation",
        themeValue: "waveform_pulse",
        icon: "pulse-outline",
    },
    {
        id: "animation_helix_orbit",
        name: "Helix Orbit",
        description: "A double-helix DNA strand weaving around your focus orb.",
        cost: 15000,
        type: "animation",
        themeValue: "helix_orbit",
        icon: "git-compare-outline",
    },
    {
        id: "animation_mandala_bloom",
        addedAt: "2026-12-16",
        name: "Mandala Bloom",
        description: "Layered petals slowly turning like a meditative mandala. Calm and centered.",
        cost: 9000,
        type: "animation",
        themeValue: "mandala_bloom",
        icon: "flower-outline",
    },
    {
        id: "animation_saturn_rings",
        addedAt: "2026-12-16",
        name: "Saturn Rings",
        description: "Tilted planetary rings slowly turning in a calm orbit.",
        cost: 11000,
        type: "animation",
        themeValue: "saturn_rings",
        icon: "ellipse-outline",
    },
    {
        id: "animation_comet_trail",
        addedAt: "2026-12-16",
        name: "Comet Trail",
        description: "A single comet gliding quietly, leaving a soft fading trail.",
        cost: 8000,
        type: "animation",
        themeValue: "comet_trail",
        icon: "navigate-outline",
    },
    {
        id: "animation_clockwork",
        addedAt: "2026-12-16",
        name: "Clockwork",
        description: "Slow-turning gears and gentle ticks for steady concentration.",
        cost: 7500,
        type: "animation",
        themeValue: "clockwork",
        icon: "time-outline",
    },
    {
        id: "animation_breathe",
        addedAt: "2026-12-16",
        name: "Breathe",
        description: "A slowly expanding ring that guides you through calm, steady breaths.",
        cost: 6000,
        type: "animation",
        themeValue: "breathe",
        icon: "body-outline",
    },
    {
        id: "animation_tide",
        addedAt: "2026-12-16",
        name: "Tide",
        description: "Gentle rolling waves rising with every moment you stay focused.",
        cost: 7000,
        type: "animation",
        themeValue: "tide",
        icon: "water-outline",
    },
    {
        id: "animation_aperture",
        addedAt: "2026-12-16",
        name: "Aperture",
        description: "A camera iris slowly opening as your session deepens.",
        cost: 8500,
        type: "animation",
        themeValue: "aperture",
        icon: "camera-outline",
    },
    {
        id: "animation_gyroscope",
        addedAt: "2026-12-16",
        name: "Gyroscope",
        description: "Interlocking rings turning in a hypnotic, weightless spin.",
        cost: 9500,
        type: "animation",
        themeValue: "gyroscope",
        icon: "sync-outline",
    },
    {
        id: "animation_radar",
        addedAt: "2026-12-16",
        name: "Radar",
        description: "A quiet sweeping radar with soft pings around your orb.",
        cost: 8000,
        type: "animation",
        themeValue: "radar",
        icon: "scan-outline",
    },
    {
        id: "animation_diya_ring",
        addedAt: "2026-12-16",
        name: "Diya Ring",
        description: "A ring of tiny oil lamps lighting up as you focus.",
        cost: 12000,
        type: "animation",
        themeValue: "diya_ring",
        icon: "flame-outline",
    },
    {
        id: "animation_moon_phases",
        addedAt: "2026-12-16",
        name: "Moon Phases",
        description: "Eight moons cycling through gentle phases as time passes.",
        cost: 10500,
        type: "animation",
        themeValue: "moon_phases",
        icon: "moon-outline",
    },
    {
        id: "animation_contours",
        addedAt: "2026-12-16",
        name: "Contours",
        description: "Soft topographic lines drifting like calm water ripples.",
        cost: 6500,
        type: "animation",
        themeValue: "contours",
        icon: "map-outline",
    },
]