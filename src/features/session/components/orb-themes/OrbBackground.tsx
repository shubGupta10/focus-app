import { ClassicProgressBackground } from "./ClassicProgressBackground";
import { ConstellationBackground } from "./ConstellationBackground";
import { EclipseBackground } from "./EclipseBackground";
import { HelixOrbitBackground } from "./HelixOrbitBackground";
import { OrbBackgroundProps } from "./OrbBackgroundProps";
import { ParticleDriftBackground } from "./ParticleDriftBackground";
import { PrismaticCoreBackground } from "./PrismaticCoreBackground";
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
import { SolarSystemBackground } from "./SolarSystemBackground";
import { WaveformPulseBackground } from "./WaveformPulseBackground";
import { ZenRipplesBackground } from "./ZenRipplesBackground";

export function OrbBackground({
    themeValue,
    ...props
}: OrbBackgroundProps & { themeValue: string }) {
    switch (themeValue) {
        case "classic":
            return <ClassicProgressBackground {...props} />;
        case "particle_drift":
            return <ParticleDriftBackground {...props} />;
        case "waveform_pulse":
            return <WaveformPulseBackground {...props} />;
        case "helix_orbit":
            return <HelixOrbitBackground {...props} />;
        case "constellation":
            return <ConstellationBackground {...props} />;
        case "prismatic_core":
            return <PrismaticCoreBackground {...props} />;
        case "zen_ripples":
            return <ZenRipplesBackground {...props} />;
        case "eclipse":
            return <EclipseBackground {...props} />;
        case "mandala_bloom":
            return <MandalaBloomBackground {...props} />;
        case "saturn_rings":
            return <SaturnRingsBackground {...props} />;
        case "comet_trail":
            return <CometTrailBackground {...props} />;
        case "clockwork":
            return <ClockworkBackground {...props} />;
        case "breathe":
            return <BreatheBackground {...props} />;
        case "tide":
            return <TideBackground {...props} />;
        case "aperture":
            return <ApertureBackground {...props} />;
        case "gyroscope":
            return <GyroscopeBackground {...props} />;
        case "radar":
            return <RadarBackground {...props} />;
        case "diya_ring":
            return <DiyaRingBackground {...props} />;
        case "moon_phases":
            return <MoonPhasesBackground {...props} />;
        case "contours":
            return <ContoursBackground {...props} />;
        case "solar":
        default:
            return <SolarSystemBackground {...props} />;
    }
}
