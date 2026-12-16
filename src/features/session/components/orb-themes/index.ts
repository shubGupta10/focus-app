import { ComponentType } from "react";
import { ClassicProgressBackground } from "./ClassicProgressBackground";
import { ConstellationBackground } from "./ConstellationBackground";
import { HelixOrbitBackground } from "./HelixOrbitBackground";
import { OrbBackgroundProps } from "./OrbBackgroundProps";
import { ParticleDriftBackground } from "./ParticleDriftBackground";
import { SolarSystemBackground } from "./SolarSystemBackground";
import { WaveformPulseBackground } from "./WaveformPulseBackground";
import { PrismaticCoreBackground } from "./PrismaticCoreBackground";
import { ZenRipplesBackground } from "./ZenRipplesBackground";
import { EclipseBackground } from "./EclipseBackground";
import { MandalaBloomBackground } from "./MandalaBloomBackground";
import { SaturnRingsBackground } from "./SaturnRingsBackground";
import { CometTrailBackground } from "./CometTrailBackground";
import { ClockworkBackground } from "./ClockworkBackground";
import { BreatheBackground } from "./BreatheBackground";
import { TideBackground } from "./TideBackground";
import { ApertureBackground } from "./ApertureBackground";
import { GyroscopeBackground } from "./GyroscopeBackground";
import { RadarBackground } from "./RadarBackground";
import { DiyaRingBackground } from "./DiyaRingBackground";
import { MoonPhasesBackground } from "./MoonPhasesBackground";
import { ContoursBackground } from "./ContoursBackground";

const ORB_REGISTRY: Record<string, ComponentType<OrbBackgroundProps>> = {
    solar: SolarSystemBackground,
    classic: ClassicProgressBackground,
    particle_drift: ParticleDriftBackground,
    waveform_pulse: WaveformPulseBackground,
    helix_orbit: HelixOrbitBackground,
    constellation: ConstellationBackground,
    prismatic_core: PrismaticCoreBackground,
    zen_ripples: ZenRipplesBackground,
    eclipse: EclipseBackground,
    mandala_bloom: MandalaBloomBackground,
    saturn_rings: SaturnRingsBackground,
    comet_trail: CometTrailBackground,
    clockwork: ClockworkBackground,
    breathe: BreatheBackground,
    tide: TideBackground,
    aperture: ApertureBackground,
    gyroscope: GyroscopeBackground,
    radar: RadarBackground,
    diya_ring: DiyaRingBackground,
    moon_phases: MoonPhasesBackground,
    contours: ContoursBackground,
};

export function getOrbBackground(themeValue: string): ComponentType<OrbBackgroundProps> {
    return ORB_REGISTRY[themeValue] ?? SolarSystemBackground;
}

export { OrbBackground } from "./OrbBackground";