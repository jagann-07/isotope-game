/**
 * Level configuration loader.
 * Fetches config/levels.json when served over HTTP(S), with a built-in fallback
 * so the app also works when opened directly via file://.
 */
(function (global) {
  const FALLBACK_LEVELS = [
    {
      id: 1,
      name: "Cesium Calibration",
      isotope: "Cs-137",
      targetVoltage: 42.0,
      tolerance: 2.5,
      drift: 0.0,
      requiredFriction: "high",
      color: "#38bdf8",
      description: "Stabilize the Cs-137 reference cell under HIGH friction damping."
    },
    {
      id: 2,
      name: "Cobalt Resonance",
      isotope: "Co-60",
      targetVoltage: 67.5,
      tolerance: 1.8,
      drift: 0.15,
      requiredFriction: "zero",
      color: "#818cf8",
      description: "Engage ZERO friction bearings to sustain Co-60 gamma resonance."
    },
    {
      "id": 3,
      name: "Uranium Harmonic",
      isotope: "U-235",
      targetVoltage: 28.4,
      tolerance: 1.2,
      drift: 0.3,
      requiredFriction: "high",
      color: "#4ade80",
      description: "Use HIGH friction braking to dampen U-235 harmonic oscillation."
    },
    {
      id: 4,
      name: "Plutonium Threshold",
      isotope: "Pu-239",
      targetVoltage: 84.6,
      tolerance: 0.8,
      drift: 0.45,
      requiredFriction: "zero",
      color: "#facc15",
      description: "Switch to ZERO friction to reach peak Pu-239 energy efficiency."
    },
    {
      id: 5,
      name: "Californium Singularity",
      isotope: "Cf-252",
      targetVoltage: 53.2,
      tolerance: 0.5,
      drift: 0.65,
      requiredFriction: "zero",
      color: "#f43f5e",
      description: "Maintain ZERO friction equilibrium on the Cf-252 neutron emitter."
    }
  ];

  async function loadLevels() {
    try {
      const response = await fetch("config/levels.json", { cache: "no-store" });
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }
      const data = await response.json();
      if (Array.isArray(data.levels) && data.levels.length > 0) {
        return data.levels;
      }
    } catch (_err) {
      // Graceful fallback for file:// or offline environments
    }
    return FALLBACK_LEVELS;
  }

  global.IsotopeLevels = { loadLevels };
})(window);
