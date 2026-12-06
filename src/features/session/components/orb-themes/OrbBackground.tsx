import { ClassicProgressBackground } from "./ClassicProgressBackground";
import { ConstellationBackground } from "./ConstellationBackground";
import { EclipseBackground } from "./EclipseBackground";
import { HelixOrbitBackground } from "./HelixOrbitBackground";
import { OrbBackgroundProps } from "./OrbBackgroundProps";
import { ParticleDriftBackground } from "./ParticleDriftBackground";
import { PrismaticCoreBackground } from "./PrismaticCoreBackground";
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
        case "solar":
        default:
            return <SolarSystemBackground {...props} />;
    }
}
