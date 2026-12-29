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
      color: "#38bdf8",
      description: "Stabilize the Cs-137 reference cell by matching the target potential."
    },
    {
      id: 2,
      name: "Cobalt Resonance",
      isotope: "Co-60",
      targetVoltage: 67.5,
      tolerance: 1.8,
      drift: 0.15,
      color: "#818cf8",
      description: "Compensate for mild thermal drift on the Co-60 gamma source."
    },
    {
      id: 3,
      name: "Uranium Harmonic",
      isotope: "U-235",
      targetVoltage: 28.4,
      tolerance: 1.2,
      drift: 0.3,
      color: "#4ade80",
      description: "Fine-tune the potentiometer to lock the U-235 flux."
    },
    {
      id: 4,
      name: "Plutonium Threshold",
      isotope: "Pu-239",
      targetVoltage: 84.6,
      tolerance: 0.8,
      drift: 0.45,
      color: "#facc15",
      description: "High-precision balance required under active Pu-239 oscillation."
    },
    {
      id: 5,
      name: "Californium Singularity",
      isotope: "Cf-252",
      targetVoltage: 53.2,
      tolerance: 0.5,
      drift: 0.65,
      color: "#f43f5e",
      description: "Maintain critical equilibrium on the Cf-252 neutron emitter."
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
