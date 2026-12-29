/**
 * Main controller for the Isotope Potentiometer application.
 */
(function (global) {
  const MIN_VAL = 0;
  const MAX_VAL = 100;

  const state = {
    levels: [],
    currentLevelIndex: 0,
    potentiometerValue: 0,
    lockedLevels: new Set(),
    driftPhase: 0,
    lastTickBucket: -1,
    isDraggingDial: false
  };

  const dom = {};

  function cacheDom() {
    dom.hudLevel = document.getElementById("hud-level");
    dom.hudIsotope = document.getElementById("hud-isotope");
    dom.hudTarget = document.getElementById("hud-target");
    dom.hudTolerance = document.getElementById("hud-tolerance");
    dom.hudCurrent = document.getElementById("hud-current");
    dom.hudDelta = document.getElementById("hud-delta");
    dom.hudStability = document.getElementById("hud-stability");
    dom.stabilityFill = document.getElementById("stability-fill");

    dom.levelName = document.getElementById("level-name");
    dom.levelDesc = document.getElementById("level-desc");
    dom.statusBadge = document.getElementById("status-badge");
    dom.isotopeSprite = document.getElementById("isotope-sprite");
    dom.stageRing = document.getElementById("stage-ring");

    dom.dialContainer = document.getElementById("potentiometer-dial");
    dom.dialSprite = document.getElementById("dial-sprite");
    dom.dialReadout = document.getElementById("dial-value-display");
    dom.slider = document.getElementById("potentiometer-slider");

    dom.prevBtn = document.getElementById("prev-level-btn");
    dom.nextBtn = document.getElementById("next-level-btn");
    dom.lockBtn = document.getElementById("lock-btn");
    dom.resetBtn = document.getElementById("reset-btn");
    dom.audioToggle = document.getElementById("audio-toggle");
    dom.feedbackLog = document.getElementById("feedback-log");
  }

  function clamp(val, min, max) {
    return Math.min(max, Math.max(min, val));
  }

  function getCurrentLevel() {
    return state.levels[state.currentLevelIndex];
  }

  function getMeasuredPotential() {
    const level = getCurrentLevel();
    if (!level) return state.potentiometerValue;
    const driftOffset = Math.sin(state.driftPhase) * (level.drift || 0) * 5;
    return clamp(state.potentiometerValue + driftOffset, MIN_VAL, MAX_VAL);
  }

  function setPotentiometerValue(nextVal, playAudio = true) {
    const rounded = Math.round(clamp(nextVal, MIN_VAL, MAX_VAL) * 10) / 10;
    state.potentiometerValue = rounded;
    dom.slider.value = String(rounded);
    dom.dialReadout.textContent = rounded.toFixed(1);
    dom.dialContainer.setAttribute("aria-valuenow", String(rounded));

    const angle = -135 + (rounded / MAX_VAL) * 270;
    dom.dialSprite.style.transform = `rotate(${angle}deg)`;

    const bucket = Math.floor(rounded);
    if (playAudio && bucket !== state.lastTickBucket) {
      state.lastTickBucket = bucket;
      global.IsotopeAudio.playTick(rounded);
    }

    renderTelemetry();
  }

  function renderLevel() {
    const level = getCurrentLevel();
    if (!level) return;

    dom.hudLevel.textContent = `${state.currentLevelIndex + 1} / ${state.levels.length}`;
    dom.hudIsotope.textContent = level.isotope;
    dom.hudTarget.textContent = `${level.targetVoltage.toFixed(1)} mV`;
    dom.hudTolerance.textContent = `± ${level.tolerance.toFixed(1)} mV`;

    dom.levelName.textContent = level.name;
    dom.levelDesc.textContent = level.description;
    dom.stageRing.style.borderColor = level.color;

    dom.prevBtn.disabled = state.currentLevelIndex === 0;
    dom.nextBtn.disabled = state.currentLevelIndex === state.levels.length - 1;

    renderTelemetry();
  }

  function renderTelemetry() {
    const level = getCurrentLevel();
    if (!level) return;

    const measured = getMeasuredPotential();
    const delta = Math.abs(measured - level.targetVoltage);
    const inTolerance = delta <= level.tolerance;
    const isLocked = state.lockedLevels.has(level.id);

    const stability = clamp(Math.round(100 - (delta / 25) * 100), 0, 100);

    dom.hudCurrent.textContent = `${measured.toFixed(1)} mV`;
    dom.hudDelta.textContent = `Δ ${delta.toFixed(1)} mV`;
    dom.hudStability.textContent = `${stability}%`;
    dom.stabilityFill.style.width = `${stability}%`;
    dom.stabilityFill.style.backgroundColor = inTolerance ? "var(--success)" : level.color;

    const scale = 0.85 + (stability / 100) * 0.3;
    dom.isotopeSprite.style.transform = `scale(${scale.toFixed(2)})`;

    if (isLocked) {
      dom.statusBadge.textContent = "LOCKED";
      dom.statusBadge.className = "status-badge status-locked";
      dom.lockBtn.textContent = "Calibrated";
      dom.lockBtn.disabled = true;
    } else if (inTolerance) {
      dom.statusBadge.textContent = "IN RANGE";
      dom.statusBadge.className = "status-badge status-near";
      dom.lockBtn.textContent = "Lock Calibration";
      dom.lockBtn.disabled = false;
    } else {
      dom.statusBadge.textContent = "UNCALIBRATED";
      dom.statusBadge.className = "status-badge status-idle";
      dom.lockBtn.textContent = "Lock Calibration";
      dom.lockBtn.disabled = false;
    }
  }

  function handleLockAttempt() {
    const level = getCurrentLevel();
    if (!level) return;

    const measured = getMeasuredPotential();
    const delta = Math.abs(measured - level.targetVoltage);

    if (delta <= level.tolerance) {
      state.lockedLevels.add(level.id);
      global.IsotopeAudio.playLock();
      dom.feedbackLog.textContent = `${level.isotope} locked at ${measured.toFixed(1)} mV (Δ ${delta.toFixed(1)} mV).`;
      renderTelemetry();
    } else {
      global.IsotopeAudio.playError();
      dom.feedbackLog.textContent = `Calibration out of tolerance (Δ ${delta.toFixed(1)} mV > ±${level.tolerance.toFixed(1)} mV).`;
    }
  }

  function updateDialFromPointer(clientX, clientY) {
    const rect = dom.dialContainer.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const rad = Math.atan2(clientY - cy, clientX - cx);
    let deg = (rad * 180) / Math.PI + 90;
    if (deg > 180) deg -= 360;

    const clampedDeg = clamp(deg, -135, 135);
    const value = ((clampedDeg + 135) / 270) * MAX_VAL;
    setPotentiometerValue(value);
  }

  function bindEvents() {
    dom.slider.addEventListener("input", (e) => {
      setPotentiometerValue(parseFloat(e.target.value));
    });

    dom.dialContainer.addEventListener("pointerdown", (e) => {
      state.isDraggingDial = true;
      dom.dialContainer.setPointerCapture(e.pointerId);
      updateDialFromPointer(e.clientX, e.clientY);
    });

    dom.dialContainer.addEventListener("pointermove", (e) => {
      if (!state.isDraggingDial) return;
      updateDialFromPointer(e.clientX, e.clientY);
    });

    dom.dialContainer.addEventListener("pointerup", () => {
      state.isDraggingDial = false;
    });

    dom.dialContainer.addEventListener("keydown", (e) => {
      const step = e.shiftKey ? 1.0 : 0.1;
      if (e.key === "ArrowRight" || e.key === "ArrowUp") {
        e.preventDefault();
        setPotentiometerValue(state.potentiometerValue + step);
      } else if (e.key === "ArrowLeft" || e.key === "ArrowDown") {
        e.preventDefault();
        setPotentiometerValue(state.potentiometerValue - step);
      }
    });

    dom.lockBtn.addEventListener("click", handleLockAttempt);

    dom.prevBtn.addEventListener("click", () => {
      if (state.currentLevelIndex > 0) {
        state.currentLevelIndex -= 1;
        renderLevel();
        dom.feedbackLog.textContent = `Switched to ${getCurrentLevel().name}.`;
      }
    });

    dom.nextBtn.addEventListener("click", () => {
      if (state.currentLevelIndex < state.levels.length - 1) {
        state.currentLevelIndex += 1;
        renderLevel();
        dom.feedbackLog.textContent = `Switched to ${getCurrentLevel().name}.`;
      }
    });

    dom.resetBtn.addEventListener("click", () => {
      state.lockedLevels.clear();
      state.currentLevelIndex = 0;
      setPotentiometerValue(0, false);
      renderLevel();
      dom.feedbackLog.textContent = "System reset. Ready for Level 1 calibration.";
    });

    dom.audioToggle.addEventListener("click", () => {
      const next = !global.IsotopeAudio.enabled;
      global.IsotopeAudio.setEnabled(next);
      dom.audioToggle.textContent = next ? "Sound: ON" : "Sound: OFF";
      dom.audioToggle.setAttribute("aria-pressed", String(next));
    });
  }

  function startDriftLoop() {
    setInterval(() => {
      state.driftPhase += 0.12;
      renderTelemetry();
    }, 100);
  }

  async function init() {
    cacheDom();
    state.levels = await global.IsotopeLevels.loadLevels();
    bindEvents();
    setPotentiometerValue(0, false);
    renderLevel();
    startDriftLoop();
  }

  document.addEventListener("DOMContentLoaded", init);
})(window);
