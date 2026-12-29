/**
 * Main controller for the Isotope Potentiometer application.
 */
(function (global) {
  const MIN_VAL = 0;
  const MAX_VAL = 100;
  const STORAGE_KEY = "isotope_potentiometer_progress_v1";

  const state = {
    levels: [],
    currentLevelIndex: 0,
    unlockedLevelCount: 1,
    potentiometerValue: 0,
    totalResistanceK: 10,
    motorA: { enabled: true, direction: 1 },
    motorB: { enabled: true, direction: 1 },
    frictionMode: "high",
    integrity: 100,
    failed: false,
    paused: false,
    score: 0,
    levelElapsedSec: 0,
    successfulActions: 0,
    achievements: new Set(),
    coreStage: 0,
    lockedLevels: new Set(),
    driftPhase: 0,
    lastTickBucket: -1,
    isDraggingDial: false,
    isDraggingCanvasPot: false,
    isDraggingWiper: false,
    lastDialDeg: null,
    heldKeys: new Set(),
    shiftHeld: false,
    activeScreen: "menu",
    activeModal: null,
    lastFocusedBeforeModal: null,
    gridEnabled: true
  };

  const dom = {};

  function cacheDom() {
    dom.menuScreen = document.getElementById("menu-screen");
    dom.gameScreen = document.getElementById("game-screen");

    dom.menuButtons = Array.from(document.querySelectorAll(".menu-nav .menu-btn"));
    dom.btnPlay = document.getElementById("btn-play");
    dom.btnLevels = document.getElementById("btn-levels");
    dom.btnInstructions = document.getElementById("btn-instructions");
    dom.btnSettings = document.getElementById("btn-settings");
    dom.btnExit = document.getElementById("btn-exit");

    dom.levelsPanel = document.getElementById("levels-panel");
    dom.instructionsPanel = document.getElementById("instructions-panel");
    dom.settingsPanel = document.getElementById("settings-panel");
    dom.exitPanel = document.getElementById("exit-panel");
    dom.levelSelectGrid = document.getElementById("level-select-grid");

    dom.settingAudioBtn = document.getElementById("setting-audio-btn");
    dom.settingMusicBtn = document.getElementById("setting-music-btn");
    dom.settingGridBtn = document.getElementById("setting-grid-btn");
    dom.settingResetBtn = document.getElementById("setting-reset-btn");
    dom.btnReenter = document.getElementById("btn-reenter");
    dom.menuBtn = document.getElementById("menu-btn");

    dom.hudLevel = document.getElementById("hud-level");
    dom.hudIsotope = document.getElementById("hud-isotope");
    dom.hudTarget = document.getElementById("hud-target");
    dom.hudTolerance = document.getElementById("hud-tolerance");
    dom.hudCurrent = document.getElementById("hud-current");
    dom.hudDelta = document.getElementById("hud-delta");
    dom.hudStability = document.getElementById("hud-stability");
    dom.stabilityFill = document.getElementById("stability-fill");
    dom.hudVoltageSplit = document.getElementById("hud-voltage-split");
    dom.hudResistanceTotal = document.getElementById("hud-resistance-total");
    dom.hudMotorSpeeds = document.getElementById("hud-motor-speeds");
    dom.hudFrictionState = document.getElementById("hud-friction-state");
    dom.hudFrictionMatch = document.getElementById("hud-friction-match");
    dom.hudParticles = document.getElementById("hud-particles");
    dom.hudProgressText = document.getElementById("hud-progress-text");
    dom.hudProgressFill = document.getElementById("hud-progress-fill");
    dom.missionStrip = document.getElementById("mission-strip");

    dom.stepAlign = document.getElementById("step-align");
    dom.stepFriction = document.getElementById("step-friction");
    dom.stepLock = document.getElementById("step-lock");

    dom.completeOverlay = document.getElementById("level-complete-overlay");
    dom.completeTitle = document.getElementById("complete-title");
    dom.completeSummary = document.getElementById("complete-summary");
    dom.completeScore = document.getElementById("complete-score");
    dom.completeNextBtn = document.getElementById("complete-next-btn");
    dom.completeReplayBtn = document.getElementById("complete-replay-btn");
    dom.completeMenuBtn = document.getElementById("complete-menu-btn");
    dom.failOverlay = document.getElementById("fail-overlay");
    dom.failSummary = document.getElementById("fail-summary");
    dom.retryLevelBtn = document.getElementById("retry-level-btn");
    dom.failMenuBtn = document.getElementById("fail-menu-btn");
    dom.pauseBtn = document.getElementById("pause-btn");
    dom.fullscreenBtn = document.getElementById("fullscreen-btn");
    dom.pauseOverlay = document.getElementById("pause-overlay");
    dom.resumeBtn = document.getElementById("resume-btn");
    dom.restartLevelBtn = document.getElementById("restart-level-btn");
    dom.pauseMenuBtn = document.getElementById("pause-menu-btn");

    dom.levelName = document.getElementById("level-name");
    dom.levelDesc = document.getElementById("level-desc");
    dom.statusBadge = document.getElementById("status-badge");
    dom.labCanvas = document.getElementById("lab-canvas");

    dom.dialContainer = document.getElementById("potentiometer-dial");
    dom.dialSprite = document.getElementById("dial-sprite");
    dom.dialReadout = document.getElementById("dial-value-display");
    dom.slider = document.getElementById("potentiometer-slider");

    dom.wiperTrack = document.getElementById("wiper-track");
    dom.wiperFillR1 = document.getElementById("wiper-fill-r1");
    dom.wiperThumb = document.getElementById("wiper-thumb");
    dom.wiperRatioText = document.getElementById("wiper-ratio-text");
    dom.totalResistanceSelect = document.getElementById("total-resistance-select");
    dom.readoutR1 = document.getElementById("readout-r1");
    dom.readoutR2 = document.getElementById("readout-r2");
    dom.readoutVout = document.getElementById("readout-vout");
    dom.readoutVdrop = document.getElementById("readout-vdrop");

    dom.motorAVoltage = document.getElementById("motor-a-voltage");
    dom.motorARpm = document.getElementById("motor-a-rpm");
    dom.motorAPower = document.getElementById("motor-a-power");
    dom.motorADir = document.getElementById("motor-a-dir");
    dom.motorBalanceText = document.getElementById("motor-balance-text");
    dom.motorBalanceFillA = document.getElementById("motor-balance-fill-a");

    dom.motorBVoltage = document.getElementById("motor-b-voltage");
    dom.motorBRpm = document.getElementById("motor-b-rpm");
    dom.motorBPower = document.getElementById("motor-b-power");
    dom.motorBDir = document.getElementById("motor-b-dir");

    dom.frictionHighBtn = document.getElementById("friction-high-btn");
    dom.frictionZeroBtn = document.getElementById("friction-zero-btn");
    dom.energyEfficiency = document.getElementById("energy-efficiency");
    dom.frictionReqText = document.getElementById("friction-req-text");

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

  const CORE_STAGES = [
    { targetVoltage: 53.2, tolerance: 1.0, requiredFriction: "zero", label: "Stage 1/3: Neutron Ignition" },
    { targetVoltage: 24.5, tolerance: 0.9, requiredFriction: "high", label: "Stage 2/3: Harmonic Damping" },
    { targetVoltage: 78.8, tolerance: 0.7, requiredFriction: "zero", label: "Stage 3/3: Core Equilibrium" }
  ];

  function getCurrentLevel() {
    const base = state.levels[state.currentLevelIndex];
    if (!base) return null;
    if (base.id === 5) {
      const stage = CORE_STAGES[state.coreStage] || CORE_STAGES[0];
      return {
        ...base,
        name: `${base.name} — ${stage.label}`,
        targetVoltage: stage.targetVoltage,
        tolerance: stage.tolerance,
        requiredFriction: stage.requiredFriction
      };
    }
    return base;
  }

  function getMeasuredPotential() {
    const level = getCurrentLevel();
    if (!level) return state.potentiometerValue;
    const driftOffset = Math.sin(state.driftPhase) * (level.drift || 0) * 5;
    return clamp(state.potentiometerValue + driftOffset, MIN_VAL, MAX_VAL);
  }

  function setPaused(paused) {
    if (state.activeScreen !== "game") return;
    state.paused = Boolean(paused);
    state.heldKeys.clear();
    if (dom.pauseOverlay) {
      dom.pauseOverlay.classList.toggle("hidden", !state.paused);
    }
    if (dom.fullscreenBtn) {
      const updateFullscreenLabel = () => {
        dom.fullscreenBtn.textContent = document.fullscreenElement ? "Exit Fullscreen" : "Fullscreen";
      };
      dom.fullscreenBtn.addEventListener("click", () => {
        if (!document.fullscreenElement) {
          document.documentElement.requestFullscreen?.().catch(() => {});
        } else {
          document.exitFullscreen?.().catch(() => {});
        }
      });
      document.addEventListener("fullscreenchange", updateFullscreenLabel);
    }

    if (dom.pauseBtn) {
      dom.pauseBtn.textContent = state.paused ? "Resume (P)" : "Pause (P)";
    }
    dom.feedbackLog.textContent = state.paused
      ? "Simulation paused. Press Resume or P to continue."
      : "Simulation resumed.";
  }

  function restartCurrentLevel() {
    state.paused = false;
    state.failed = false;
    state.integrity = 100;
    state.levelElapsedSec = 0;
    state.successfulActions = 0;
    state.heldKeys.clear();
    if (getCurrentLevel()?.id === 5) {
      state.coreStage = 0;
    }
    if (dom.pauseOverlay) dom.pauseOverlay.classList.add("hidden");
    if (dom.failOverlay) dom.failOverlay.classList.add("hidden");
    if (dom.completeOverlay) dom.completeOverlay.classList.add("hidden");
    if (dom.pauseBtn) dom.pauseBtn.textContent = "Pause (P)";
    if (state.labRenderer) {
      state.labRenderer.decayParticles = [];
      state.labRenderer.catchableIsotopes = [];
      state.labRenderer.player.x = 400;
      state.labRenderer.player.vx = 0;
    }
    setPotentiometerValue(0, false);
    renderLevel();
    dom.feedbackLog.textContent = `Restarted Level ${state.currentLevelIndex + 1}.`;
  }

  function showScreen(screenName) {
    closeModal();
    state.paused = false;
    if (dom.pauseOverlay) dom.pauseOverlay.classList.add("hidden");
    if (dom.pauseBtn) dom.pauseBtn.textContent = "Pause (P)";
    state.activeScreen = screenName;
    if (screenName === "game") {
      dom.menuScreen.classList.add("hidden");
      dom.gameScreen.classList.remove("hidden");
      if (state.labRenderer) {
        state.labRenderer.resize();
      }
      renderLevel();
      dom.dialContainer.focus();
    } else {
      dom.gameScreen.classList.add("hidden");
      dom.menuScreen.classList.remove("hidden");
      dom.btnPlay.focus();
    }
  }

  function openModal(modalEl, triggerEl) {
    closeModal(false);
    state.lastFocusedBeforeModal = triggerEl || document.activeElement;
    state.activeModal = modalEl;
    modalEl.classList.remove("hidden");

    const focusTarget = modalEl.querySelector("button, [tabindex]");
    if (focusTarget) {
      focusTarget.focus();
    }
  }

  function closeModal(restoreFocus = true) {
    if (!state.activeModal) return;
    state.activeModal.classList.add("hidden");
    state.activeModal = null;
    if (restoreFocus && state.lastFocusedBeforeModal) {
      state.lastFocusedBeforeModal.focus();
      state.lastFocusedBeforeModal = null;
    }
  }

  function saveProgress() {
    try {
      const payload = {
        unlockedLevelCount: state.unlockedLevelCount,
        lockedLevels: Array.from(state.lockedLevels)
      };
      global.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch (_err) {
      // Ignore storage errors in restricted contexts
    }
  }

  function loadProgress() {
    try {
      const raw = global.localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      const data = JSON.parse(raw);
      if (Array.isArray(data.lockedLevels)) {
        state.lockedLevels = new Set(data.lockedLevels);
      }
      if (typeof data.unlockedLevelCount === "number" && data.unlockedLevelCount >= 1) {
        state.unlockedLevelCount = Math.min(state.levels.length || 5, Math.floor(data.unlockedLevelCount));
      }
    } catch (_err) {
      // Ignore malformed storage data
    }
  }

  function renderLevelSelection() {
    dom.levelSelectGrid.innerHTML = "";
    state.levels.forEach((level, idx) => {
      const isUnlocked = idx < state.unlockedLevelCount;
      const isLocked = state.lockedLevels.has(level.id);
      const tile = document.createElement("button");
      tile.type = "button";
      tile.className = "level-tile";
      tile.disabled = !isUnlocked;
      const statusText = isLocked ? "CALIBRATED" : isUnlocked ? "PENDING" : "LOCKED";
      const statusColor = isLocked ? "var(--success)" : isUnlocked ? "var(--accent)" : "var(--text-muted)";
      tile.innerHTML = `
        <div class="level-tile-top">
          <span>LEVEL ${level.id} // ${level.isotope}</span>
          <span style="color: ${statusColor}">${statusText}</span>
        </div>
        <div class="level-tile-name">${level.name}</div>
        <div class="level-tile-meta">
          Target: ${level.targetVoltage.toFixed(1)} mV (±${level.tolerance.toFixed(1)} mV)
        </div>
      `;
      if (isUnlocked) {
        tile.addEventListener("click", () => {
          global.IsotopeAudio.playTick(50);
          state.currentLevelIndex = idx;
          showScreen("game");
          dom.feedbackLog.textContent = `Loaded Level ${level.id}: ${level.name}.`;
        });
      }
      dom.levelSelectGrid.appendChild(tile);
    });
  }

  function syncAudioUI() {
    const enabled = global.IsotopeAudio.enabled;
    dom.audioToggle.textContent = enabled ? "Sound: ON" : "Sound: OFF";
    dom.audioToggle.setAttribute("aria-pressed", String(enabled));
    dom.settingAudioBtn.textContent = enabled ? "ON" : "OFF";
    dom.settingAudioBtn.setAttribute("aria-pressed", String(enabled));
    if (dom.settingMusicBtn) {
      const musicOn = global.IsotopeAudio.musicEnabled;
      dom.settingMusicBtn.textContent = musicOn ? "ON" : "OFF";
      dom.settingMusicBtn.setAttribute("aria-pressed", String(musicOn));
    }
  }

  function syncGridUI() {
    document.body.classList.toggle("no-grid", !state.gridEnabled);
    dom.settingGridBtn.textContent = state.gridEnabled ? "ON" : "OFF";
    dom.settingGridBtn.setAttribute("aria-pressed", String(state.gridEnabled));
  }

  function setPotentiometerValue(nextVal, playAudio = true) {
    const rounded = Math.round(clamp(nextVal, MIN_VAL, MAX_VAL) * 10) / 10;
    state.potentiometerValue = rounded;
    dom.slider.value = String(rounded);
    dom.dialReadout.textContent = rounded.toFixed(1);
    dom.dialContainer.setAttribute("aria-valuenow", String(rounded));

    const angle = -135 + (rounded / MAX_VAL) * 270;
    dom.dialSprite.style.transform = `rotate(${angle}deg)`;

    if (dom.wiperTrack) {
      dom.wiperFillR1.style.width = `${rounded}%`;
      dom.wiperThumb.style.left = `${rounded}%`;
      dom.wiperTrack.setAttribute("aria-valuenow", String(rounded));
      dom.wiperRatioText.textContent = `${rounded.toFixed(1)}% / ${(100 - rounded).toFixed(1)}%`;
    }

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

    dom.prevBtn.disabled = state.currentLevelIndex === 0;
    dom.nextBtn.disabled =
      state.currentLevelIndex >= state.levels.length - 1 ||
      state.currentLevelIndex + 1 >= state.unlockedLevelCount;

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
    const ratio = state.potentiometerValue / MAX_VAL;
    const r1K = state.totalResistanceK * ratio;
    const r2K = state.totalResistanceK * (1 - ratio);
    const vDrop = clamp(MAX_VAL - measured, 0, MAX_VAL);

    dom.hudCurrent.textContent = `${measured.toFixed(1)} mV`;
    dom.hudDelta.textContent = `Δ ${delta.toFixed(1)} mV`;
    dom.hudStability.textContent = `${stability}%`;
    dom.stabilityFill.style.width = `${stability}%`;
    dom.stabilityFill.style.backgroundColor = inTolerance ? "var(--success)" : level.color;

    if (dom.readoutR1) {
      dom.readoutR1.textContent = `${r1K.toFixed(2)} kΩ`;
      dom.readoutR2.textContent = `${r2K.toFixed(2)} kΩ`;
      dom.readoutVout.textContent = `${measured.toFixed(1)} mV`;
      dom.readoutVdrop.textContent = `${vDrop.toFixed(1)} mV`;
    }

    const motorAVolts = state.motorA.enabled ? vDrop : 0;
    const motorBVolts = state.motorB.enabled ? measured : 0;

    if (dom.motorAVoltage) {
      dom.motorAVoltage.textContent = `${motorAVolts.toFixed(1)} mV`;
      dom.motorBVoltage.textContent = `${motorBVolts.toFixed(1)} mV`;
      if (dom.motorBalanceText && dom.motorBalanceFillA) {
        const totalActive = motorAVolts + motorBVolts;
        const pctA = totalActive > 0 ? (motorAVolts / totalActive) * 100 : 0;
        const pctB = totalActive > 0 ? (motorBVolts / totalActive) * 100 : 0;
        dom.motorBalanceText.textContent = `${pctA.toFixed(1)}% / ${pctB.toFixed(1)}%`;
        dom.motorBalanceFillA.style.width = `${pctA}%`;
      }
      if (state.labRenderer) {
        dom.motorARpm.textContent = `${Math.abs(state.labRenderer.getMotorRpm("A"))} RPM`;
        dom.motorBRpm.textContent = `${Math.abs(state.labRenderer.getMotorRpm("B"))} RPM`;
      }
    }

    const isZeroFriction = state.frictionMode === "zero";
    const requiredFriction = level.requiredFriction || "high";
    const frictionMatched = state.frictionMode === requiredFriction;

    if (dom.frictionHighBtn) {
      dom.frictionHighBtn.classList.toggle("active", !isZeroFriction);
      dom.frictionHighBtn.setAttribute("aria-pressed", String(!isZeroFriction));
      dom.frictionZeroBtn.classList.toggle("active", isZeroFriction);
      dom.frictionZeroBtn.setAttribute("aria-pressed", String(isZeroFriction));
      dom.energyEfficiency.textContent = `Efficiency: ${isZeroFriction ? "98%" : "62%"}`;
      dom.frictionReqText.className = `friction-req ${frictionMatched ? "match" : "mismatch"}`;
      dom.frictionReqText.innerHTML = `Required for level: <strong>${requiredFriction.toUpperCase()} FRICTION</strong> (${frictionMatched ? "Matched" : "Mismatch"})`;
    }

    if (dom.stepAlign) {
      dom.stepAlign.classList.toggle("done", inTolerance || isLocked);
      dom.stepAlign.textContent = `${inTolerance || isLocked ? "✓" : "○"} 1. Align voltage to ${level.targetVoltage.toFixed(1)} mV (±${level.tolerance.toFixed(1)} mV)`;
      dom.stepFriction.classList.toggle("done", frictionMatched || isLocked);
      dom.stepFriction.textContent = `${frictionMatched || isLocked ? "✓" : "○"} 2. Match ${requiredFriction.toUpperCase()} friction (Key: F)`;
      dom.stepLock.classList.toggle("done", isLocked);
      dom.stepLock.textContent = `${isLocked ? "✓" : "○"} 3. Lock Calibration (or Space)`;
    }

    if (dom.hudVoltageSplit) {
      const rpmA = state.labRenderer ? Math.abs(state.labRenderer.getMotorRpm("A")) : 0;
      const rpmB = state.labRenderer ? Math.abs(state.labRenderer.getMotorRpm("B")) : 0;
      const particleCount = state.labRenderer ? state.labRenderer.getParticleCount() : 0;
      const doneCount = state.lockedLevels.size;
      const totalLevels = state.levels.length || 1;
      const pctDone = Math.round((doneCount / totalLevels) * 100);

      dom.hudVoltageSplit.textContent = `${motorAVolts.toFixed(1)} / ${motorBVolts.toFixed(1)} mV`;
      dom.hudResistanceTotal.textContent = `R_total: ${state.totalResistanceK.toFixed(1)} kΩ`;
      dom.hudMotorSpeeds.textContent = `A: ${rpmA} | B: ${rpmB} RPM`;
      dom.hudFrictionState.textContent = `${state.frictionMode.toUpperCase()} (${isZeroFriction ? "98%" : "62%"})`;
      dom.hudFrictionMatch.textContent = frictionMatched ? "Matches Target" : `Need ${requiredFriction.toUpperCase()}`;
      dom.hudParticles.textContent = `${particleCount} active · Shield ${state.integrity}%`;
      dom.hudProgressText.textContent = `${doneCount} / ${totalLevels} Calibrated (${pctDone}%)`;
      dom.hudProgressFill.style.width = `${pctDone}%`;

      if (isLocked) {
        dom.missionStrip.className = "mission-strip ready";
        dom.missionStrip.textContent = doneCount === totalLevels
          ? "All isotope levels calibrated! Experiment complete."
          : `${level.isotope} locked! Click Next to advance to the next level.`;
      } else if (inTolerance && frictionMatched) {
        dom.missionStrip.className = "mission-strip ready";
        dom.missionStrip.textContent = "Ready! Click Lock Calibration (or press Space / click Cyclotron).";
      } else if (inTolerance && !frictionMatched) {
        dom.missionStrip.className = "mission-strip";
        dom.missionStrip.textContent = `Voltage in range! Switch to ${requiredFriction.toUpperCase()} FRICTION (Key: F).`;
      } else {
        dom.missionStrip.className = "mission-strip";
        dom.missionStrip.textContent = `Adjust potentiometer to ${level.targetVoltage.toFixed(1)} mV (±${level.tolerance.toFixed(1)} mV) under ${requiredFriction.toUpperCase()} friction.`;
      }
    }

    if (state.labRenderer) {
      state.labRenderer.updateState({
        potentiometerValue: state.potentiometerValue,
        measuredPotential: measured,
        targetVoltage: level.targetVoltage,
        tolerance: level.tolerance,
        stability,
        totalResistanceK: state.totalResistanceK,
        r1K,
        r2K,
        frictionMode: state.frictionMode,
        motorA: {
          voltage: motorAVolts,
          enabled: state.motorA.enabled,
          direction: state.motorA.direction
        },
        motorB: {
          voltage: motorBVolts,
          enabled: state.motorB.enabled,
          direction: state.motorB.direction
        },
        inTolerance,
        isLocked,
        isotope: level.isotope,
        color: level.color
      });
    }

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
    const requiredFriction = level.requiredFriction || "high";

    if (delta > level.tolerance) {
      global.IsotopeAudio.playError();
      dom.feedbackLog.textContent = `Calibration out of tolerance (Δ ${delta.toFixed(1)} mV > ±${level.tolerance.toFixed(1)} mV).`;
      return;
    }

    if (state.frictionMode !== requiredFriction) {
      global.IsotopeAudio.playError();
      dom.feedbackLog.textContent = `Voltage matched, but switch to ${requiredFriction.toUpperCase()} FRICTION to lock ${level.isotope}.`;
      return;
    }

    if (!state.motorA.enabled || !state.motorB.enabled) {
      global.IsotopeAudio.playError();
      dom.feedbackLog.textContent = "Enable both Motor A and Motor B to balance the Dual Motor Station.";
      return;
    }

    if (level.id === 5 && state.coreStage < CORE_STAGES.length - 1) {
      state.coreStage += 1;
      global.IsotopeAudio.playLock();
      if (state.labRenderer) {
        state.labRenderer.triggerPulse();
      }
      state.integrity = Math.min(100, state.integrity + 25);
      renderLevel();
      dom.feedbackLog.textContent = `Stage ${state.coreStage}/3 cleared! ${getCurrentLevel().name} engaged (+25% shielding).`;
      return;
    }

    state.lockedLevels.add(level.id);
    state.successfulActions += 1;
    if (state.currentLevelIndex + 1 < state.levels.length) {
      state.unlockedLevelCount = Math.max(state.unlockedLevelCount, state.currentLevelIndex + 2);
    }
    saveProgress();
    global.IsotopeAudio.playLock();
    if (state.labRenderer) {
      state.labRenderer.triggerLevelComplete();
    }
    dom.feedbackLog.textContent = level.id === 5
      ? "VICTORY! All 3 Isotope Core stages stabilized!"
      : `${level.isotope} locked at ${measured.toFixed(1)} mV under ${requiredFriction.toUpperCase()} friction.`;
    renderTelemetry();

    const accuracyBonus = Math.round(Math.max(0, 1 - delta / Math.max(0.1, level.tolerance)) * 500);
    const shieldBonus = state.integrity * 5;
    const timeBonus = Math.max(0, Math.round(300 - state.levelElapsedSec * 5));
    const levelScore = 500 + accuracyBonus + shieldBonus + timeBonus;
    state.score += levelScore;

    const newBadges = [];
    if (state.levelElapsedSec < 20) {
      state.achievements.add("Speed Technician");
      newBadges.push("Speed Technician");
    }
    if (accuracyBonus >= 400) {
      state.achievements.add("Precision Calibrator");
      newBadges.push("Precision Calibrator");
    }
    if (state.integrity === 100) {
      state.achievements.add("Unscratched");
      newBadges.push("Unscratched");
    }
    if (level.id === 5) {
      state.achievements.add("Core Master");
      newBadges.push("Core Master");
    }

    if (dom.completeOverlay) {
      const isLast = state.currentLevelIndex === state.levels.length - 1;
      dom.completeTitle.textContent = isLast
        ? "VICTORY: Isotope Core Stabilized!"
        : `${level.isotope} Calibrated!`;
      dom.completeSummary.textContent = isLast
        ? `All ${state.levels.length} levels and final 3-stage core sequence completed!`
        : `Locked at ${measured.toFixed(1)} mV under ${requiredFriction.toUpperCase()} friction (${state.lockedLevels.size}/${state.levels.length} complete).`;
      if (dom.completeScore) {
        const badgeText = newBadges.length ? ` | Badges: ${newBadges.join(", ")}` : "";
        dom.completeScore.textContent = `Time: ${state.levelElapsedSec.toFixed(1)}s | Actions: ${state.successfulActions} | +${levelScore} pts (Total: ${state.score})${badgeText}`;
      }
      dom.completeNextBtn.textContent = isLast ? "Return to Menu" : "Next Level";
      dom.completeOverlay.classList.remove("hidden");
    }
  }

  function setFrictionMode(mode) {
    state.frictionMode = mode === "zero" ? "zero" : "high";
    global.IsotopeAudio.playTick(state.frictionMode === "zero" ? 80 : 35);
    renderTelemetry();
    dom.feedbackLog.textContent = state.frictionMode === "zero"
      ? "Zero friction engaged: minimal drag, high momentum coasting (98% efficiency)."
      : "High friction engaged: strong braking damping (62% efficiency).";
  }

  function resetAllProgress() {
    state.lockedLevels.clear();
    state.currentLevelIndex = 0;
    state.unlockedLevelCount = 1;
    state.coreStage = 0;
    state.integrity = 100;
    state.failed = false;
    try {
      global.localStorage.removeItem(STORAGE_KEY);
    } catch (_err) {
      // Ignore storage errors
    }
    if (dom.failOverlay) dom.failOverlay.classList.add("hidden");
    if (dom.completeOverlay) dom.completeOverlay.classList.add("hidden");
    setPotentiometerValue(0, false);
    renderLevel();
    renderLevelSelection();
    dom.feedbackLog.textContent = "System reset. Ready for Level 1 calibration.";
  }

  function angleDegToValue(deg, prevDeg) {
    // Prevent sudden 0 <-> 100 jumps across the bottom dead-zone (±180 deg)
    if (prevDeg !== null) {
      if (prevDeg > 110 && deg < -110) {
        return MAX_VAL;
      }
      if (prevDeg < -110 && deg > 110) {
        return MIN_VAL;
      }
    }
    const clampedDeg = clamp(deg, -135, 135);
    return ((clampedDeg + 135) / 270) * MAX_VAL;
  }

  function updateDialFromPointer(clientX, clientY) {
    const rect = dom.dialContainer.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const rad = Math.atan2(clientY - cy, clientX - cx);
    let deg = (rad * 180) / Math.PI + 90;
    if (deg > 180) deg -= 360;

    const value = angleDegToValue(deg, state.lastDialDeg);
    state.lastDialDeg = clamp(deg, -135, 135);
    setPotentiometerValue(value);
  }

  function bindMenuEvents() {
    dom.btnPlay.addEventListener("click", () => {
      global.IsotopeAudio.playTick(60);
      global.IsotopeAudio.startAmbient();
      showScreen("game");
    });

    dom.btnLevels.addEventListener("click", () => {
      global.IsotopeAudio.playTick(50);
      renderLevelSelection();
      openModal(dom.levelsPanel, dom.btnLevels);
    });

    dom.btnInstructions.addEventListener("click", () => {
      global.IsotopeAudio.playTick(50);
      openModal(dom.instructionsPanel, dom.btnInstructions);
    });

    dom.btnSettings.addEventListener("click", () => {
      global.IsotopeAudio.playTick(50);
      syncAudioUI();
      syncGridUI();
      openModal(dom.settingsPanel, dom.btnSettings);
    });

    dom.btnExit.addEventListener("click", () => {
      global.IsotopeAudio.playTone(220, 0.14, "sine", 0.05);
      openModal(dom.exitPanel, dom.btnExit);
      global.close();
    });

    dom.btnReenter.addEventListener("click", () => {
      global.IsotopeAudio.playTick(70);
      closeModal(true);
    });

    dom.menuBtn.addEventListener("click", () => {
      global.IsotopeAudio.playTick(40);
      showScreen("menu");
    });

    document.querySelectorAll("[data-close-modal]").forEach((btn) => {
      btn.addEventListener("click", () => {
        global.IsotopeAudio.playTick(35);
        closeModal(true);
      });
    });

    document.querySelectorAll(".modal-overlay").forEach((overlay) => {
      overlay.addEventListener("click", (e) => {
        if (e.target === overlay && overlay !== dom.exitPanel) {
          closeModal(true);
        }
      });
    });

    dom.settingAudioBtn.addEventListener("click", () => {
      global.IsotopeAudio.setEnabled(!global.IsotopeAudio.enabled);
      syncAudioUI();
      global.IsotopeAudio.playTick(60);
    });

    if (dom.settingMusicBtn) {
      dom.settingMusicBtn.addEventListener("click", () => {
        global.IsotopeAudio.setMusicEnabled(!global.IsotopeAudio.musicEnabled);
        syncAudioUI();
      });
    }

    dom.settingGridBtn.addEventListener("click", () => {
      state.gridEnabled = !state.gridEnabled;
      syncGridUI();
      global.IsotopeAudio.playTick(50);
    });

    dom.settingResetBtn.addEventListener("click", () => {
      resetAllProgress();
      global.IsotopeAudio.playTone(300, 0.12, "triangle", 0.05);
    });

    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        if (state.activeModal) {
          e.preventDefault();
          closeModal(true);
          return;
        }
        if (state.activeScreen === "game") {
          e.preventDefault();
          showScreen("menu");
          return;
        }
      }

      if (state.activeScreen !== "menu" || state.activeModal) {
        return;
      }

      const activeIdx = dom.menuButtons.indexOf(document.activeElement);
      if (e.key === "ArrowDown") {
        e.preventDefault();
        const nextIdx = activeIdx >= 0 ? (activeIdx + 1) % dom.menuButtons.length : 0;
        dom.menuButtons[nextIdx].focus();
        global.IsotopeAudio.playTick(40);
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        const prevIdx = activeIdx >= 0
          ? (activeIdx - 1 + dom.menuButtons.length) % dom.menuButtons.length
          : dom.menuButtons.length - 1;
        dom.menuButtons[prevIdx].focus();
        global.IsotopeAudio.playTick(40);
      } else if (["1", "2", "3", "4", "5"].includes(e.key)) {
        const targetBtn = dom.menuButtons[Number(e.key) - 1];
        if (targetBtn) {
          e.preventDefault();
          targetBtn.focus();
          targetBtn.click();
        }
      }
    });
  }

  function bindGameEvents() {
    dom.slider.addEventListener("input", (e) => {
      setPotentiometerValue(parseFloat(e.target.value));
    });

    const stopDialDrag = () => {
      state.isDraggingDial = false;
      state.lastDialDeg = null;
    };

    dom.dialContainer.addEventListener("pointerdown", (e) => {
      state.isDraggingDial = true;
      state.lastDialDeg = null;
      dom.dialContainer.focus();
      dom.dialContainer.setPointerCapture(e.pointerId);
      updateDialFromPointer(e.clientX, e.clientY);
    });

    dom.dialContainer.addEventListener("pointermove", (e) => {
      if (!state.isDraggingDial) return;
      updateDialFromPointer(e.clientX, e.clientY);
    });

    dom.dialContainer.addEventListener("pointerup", stopDialDrag);
    dom.dialContainer.addEventListener("pointercancel", stopDialDrag);
    dom.dialContainer.addEventListener("lostpointercapture", stopDialDrag);

    dom.dialContainer.addEventListener("wheel", (e) => {
      e.preventDefault();
      const step = e.shiftKey ? 0.1 : 0.5;
      const dir = e.deltaY < 0 ? 1 : -1;
      setPotentiometerValue(state.potentiometerValue + dir * step);
    }, { passive: false });

    const isAdjustTarget = (el) =>
      el === dom.dialContainer || el === dom.labCanvas || el === dom.wiperTrack;

    if (dom.wiperTrack) {
      const updateWiperFromClientX = (clientX) => {
        const rect = dom.wiperTrack.getBoundingClientRect();
        if (rect.width <= 0) return;
        const pct = ((clientX - rect.left) / rect.width) * 100;
        setPotentiometerValue(pct);
      };

      const stopWiperDrag = () => {
        state.isDraggingWiper = false;
      };

      dom.wiperTrack.addEventListener("pointerdown", (e) => {
        state.isDraggingWiper = true;
        dom.wiperTrack.focus();
        dom.wiperTrack.setPointerCapture(e.pointerId);
        updateWiperFromClientX(e.clientX);
      });

      dom.wiperTrack.addEventListener("pointermove", (e) => {
        if (!state.isDraggingWiper) return;
        updateWiperFromClientX(e.clientX);
      });

      dom.wiperTrack.addEventListener("pointerup", stopWiperDrag);
      dom.wiperTrack.addEventListener("pointercancel", stopWiperDrag);
      dom.wiperTrack.addEventListener("lostpointercapture", stopWiperDrag);

      dom.wiperTrack.addEventListener("wheel", (e) => {
        e.preventDefault();
        const step = e.shiftKey ? 0.1 : 0.5;
        const dir = e.deltaY < 0 ? 1 : -1;
        setPotentiometerValue(state.potentiometerValue + dir * step);
      }, { passive: false });
    }

    if (dom.totalResistanceSelect) {
      dom.totalResistanceSelect.addEventListener("change", (e) => {
        state.totalResistanceK = parseFloat(e.target.value) || 10;
        renderTelemetry();
        dom.feedbackLog.textContent = `Potentiometer total resistance set to ${state.totalResistanceK.toFixed(1)} kΩ.`;
      });
    }

    const bindMotorControls = (motorKey, label, powerBtn, dirBtn) => {
      if (!powerBtn || !dirBtn) return;
      powerBtn.addEventListener("click", () => {
        state[motorKey].enabled = !state[motorKey].enabled;
        powerBtn.textContent = state[motorKey].enabled ? "ON" : "OFF";
        powerBtn.setAttribute("aria-pressed", String(state[motorKey].enabled));
        global.IsotopeAudio.playTick(state[motorKey].enabled ? 70 : 30);
        renderTelemetry();
        dom.feedbackLog.textContent = `${label} ${state[motorKey].enabled ? "enabled" : "placed in standby"}.`;
      });

      dirBtn.addEventListener("click", () => {
        state[motorKey].direction *= -1;
        dirBtn.textContent = state[motorKey].direction > 0 ? "FWD" : "REV";
        global.IsotopeAudio.playTick(55);
        renderTelemetry();
        dom.feedbackLog.textContent = `${label} polarity switched to ${dirBtn.textContent}.`;
      });
    };

    bindMotorControls("motorA", "Motor A", dom.motorAPower, dom.motorADir);
    bindMotorControls("motorB", "Motor B", dom.motorBPower, dom.motorBDir);

    if (dom.frictionHighBtn && dom.frictionZeroBtn) {
      dom.frictionHighBtn.addEventListener("click", () => setFrictionMode("high"));
      dom.frictionZeroBtn.addEventListener("click", () => setFrictionMode("zero"));
    }

    document.addEventListener("keydown", (e) => {
      if (state.activeScreen !== "game" || state.activeModal) return;
      if (e.key.toLowerCase() === "f" && !e.repeat) {
        setFrictionMode(state.frictionMode === "high" ? "zero" : "high");
      }
    });

    document.addEventListener("keydown", (e) => {
      state.shiftHeld = e.shiftKey;
      if (state.activeScreen !== "game" || state.activeModal) return;

      const key = e.key.toLowerCase();
      if (isAdjustTarget(document.activeElement)) {
        if (["arrowright", "arrowup", "d"].includes(key)) {
          e.preventDefault();
          if (!e.repeat) {
            setPotentiometerValue(state.potentiometerValue + (e.shiftKey ? 1.0 : 0.1));
          }
          state.heldKeys.add("inc");
        } else if (["arrowleft", "arrowdown", "a"].includes(key)) {
          e.preventDefault();
          if (!e.repeat) {
            setPotentiometerValue(state.potentiometerValue - (e.shiftKey ? 1.0 : 0.1));
          }
          state.heldKeys.add("dec");
        } else if (e.key === " " || e.key === "Enter") {
          e.preventDefault();
          if (state.labRenderer) state.labRenderer.triggerPulse();
          handleLockAttempt();
        }
      }
    });

    document.addEventListener("keyup", (e) => {
      state.shiftHeld = e.shiftKey;
      const key = e.key.toLowerCase();
      if (["arrowright", "arrowup", "d"].includes(key)) {
        state.heldKeys.delete("inc");
      } else if (["arrowleft", "arrowdown", "a"].includes(key)) {
        state.heldKeys.delete("dec");
      }
    });

    global.addEventListener("blur", () => {
      state.heldKeys.clear();
      stopDialDrag();
      state.isDraggingCanvasPot = false;
      state.isDraggingWiper = false;
    });

    if (dom.labCanvas) {
      const stopCanvasDrag = () => {
        state.isDraggingCanvasPot = false;
        state.lastDialDeg = null;
      };

      dom.labCanvas.addEventListener("pointerdown", (e) => {
        if (!state.labRenderer) return;
        dom.labCanvas.focus();
        const hit = state.labRenderer.getComponentAt(e.clientX, e.clientY);

        if (hit === "potentiometer") {
          state.isDraggingCanvasPot = true;
          state.lastDialDeg = null;
          dom.labCanvas.setPointerCapture(e.pointerId);
          const deg = state.labRenderer.getPotentiometerAngleDeg(e.clientX, e.clientY);
          if (deg !== null) {
            setPotentiometerValue(angleDegToValue(deg, null));
            state.lastDialDeg = clamp(deg, -135, 135);
          }
        } else if (hit === "cyclotron") {
          state.labRenderer.triggerPulse();
          handleLockAttempt();
        } else if (hit === "motorA") {
          const step = e.shiftKey ? 0.2 : 1.0;
          setPotentiometerValue(state.potentiometerValue - step);
          dom.feedbackLog.textContent = `Motor A stepped potential down by ${step.toFixed(1)} mV.`;
        } else if (hit === "motorB") {
          const step = e.shiftKey ? 0.2 : 1.0;
          setPotentiometerValue(state.potentiometerValue + step);
          dom.feedbackLog.textContent = `Motor B stepped potential up by ${step.toFixed(1)} mV.`;
        }
      });

      dom.labCanvas.addEventListener("pointermove", (e) => {
        if (!state.labRenderer) return;
        if (state.isDraggingCanvasPot) {
          const deg = state.labRenderer.getPotentiometerAngleDeg(e.clientX, e.clientY);
          if (deg !== null) {
            const val = angleDegToValue(deg, state.lastDialDeg);
            state.lastDialDeg = clamp(deg, -135, 135);
            setPotentiometerValue(val);
          }
          return;
        }
        state.labRenderer.setPlayerTargetX(e.clientX);
        const hit = state.labRenderer.getComponentAt(e.clientX, e.clientY);
        state.labRenderer.setHoveredComponent(hit);
        dom.labCanvas.style.cursor = hit === "potentiometer" ? "grab" : hit ? "pointer" : "default";
      });

      dom.labCanvas.addEventListener("pointerleave", () => {
        if (state.labRenderer) {
          state.labRenderer.setHoveredComponent(null);
          state.labRenderer.clearPlayerTarget();
        }
        dom.labCanvas.style.cursor = "default";
      });

      dom.labCanvas.addEventListener("pointerup", stopCanvasDrag);
      dom.labCanvas.addEventListener("pointercancel", stopCanvasDrag);
      dom.labCanvas.addEventListener("lostpointercapture", stopCanvasDrag);

      dom.labCanvas.addEventListener("wheel", (e) => {
        if (!state.labRenderer) return;
        const hit = state.labRenderer.getComponentAt(e.clientX, e.clientY);
        if (hit === "potentiometer" || hit === "cyclotron") {
          e.preventDefault();
          const step = e.shiftKey ? 0.1 : 0.5;
          const dir = e.deltaY < 0 ? 1 : -1;
          setPotentiometerValue(state.potentiometerValue + dir * step);
        }
      }, { passive: false });
    }

    dom.lockBtn.addEventListener("click", handleLockAttempt);

    dom.prevBtn.addEventListener("click", () => {
      if (state.currentLevelIndex > 0) {
        if (dom.completeOverlay) dom.completeOverlay.classList.add("hidden");
        state.currentLevelIndex -= 1;
        renderLevel();
        dom.feedbackLog.textContent = `Switched to ${getCurrentLevel().name}.`;
      }
    });

    dom.nextBtn.addEventListener("click", () => {
      if (state.currentLevelIndex < state.levels.length - 1) {
        if (dom.completeOverlay) dom.completeOverlay.classList.add("hidden");
        state.currentLevelIndex += 1;
        renderLevel();
        dom.feedbackLog.textContent = `Switched to ${getCurrentLevel().name}.`;
      }
    });

    if (dom.fullscreenBtn) {
      const updateFullscreenLabel = () => {
        dom.fullscreenBtn.textContent = document.fullscreenElement ? "Exit Fullscreen" : "Fullscreen";
      };
      dom.fullscreenBtn.addEventListener("click", () => {
        if (!document.fullscreenElement) {
          document.documentElement.requestFullscreen?.().catch(() => {});
        } else {
          document.exitFullscreen?.().catch(() => {});
        }
      });
      document.addEventListener("fullscreenchange", updateFullscreenLabel);
    }

    if (dom.pauseBtn) {
      dom.pauseBtn.addEventListener("click", () => setPaused(!state.paused));
    }
    if (dom.resumeBtn) {
      dom.resumeBtn.addEventListener("click", () => setPaused(false));
    }
    if (dom.restartLevelBtn) {
      dom.restartLevelBtn.addEventListener("click", restartCurrentLevel);
    }
    if (dom.pauseMenuBtn) {
      dom.pauseMenuBtn.addEventListener("click", () => showScreen("menu"));
    }

    document.addEventListener("keydown", (e) => {
      if (state.activeScreen !== "game" || state.activeModal) return;
      if (e.key.toLowerCase() === "p" && !e.repeat) {
        e.preventDefault();
        setPaused(!state.paused);
      }
    });

    if (dom.retryLevelBtn) {
      dom.retryLevelBtn.addEventListener("click", restartCurrentLevel);
    }

    if (dom.failMenuBtn) {
      dom.failMenuBtn.addEventListener("click", () => showScreen("menu"));
    }

    if (dom.completeReplayBtn) {
      dom.completeReplayBtn.addEventListener("click", restartCurrentLevel);
    }

    if (dom.completeMenuBtn) {
      dom.completeMenuBtn.addEventListener("click", () => showScreen("menu"));
    }

    if (dom.completeNextBtn) {
      dom.completeNextBtn.addEventListener("click", () => {
        dom.completeOverlay.classList.add("hidden");
        if (state.currentLevelIndex < state.levels.length - 1) {
          state.currentLevelIndex += 1;
          renderLevel();
          dom.feedbackLog.textContent = `Switched to ${getCurrentLevel().name}.`;
        } else {
          showScreen("menu");
        }
      });
    }

    dom.resetBtn.addEventListener("click", resetAllProgress);

    dom.audioToggle.addEventListener("click", () => {
      global.IsotopeAudio.setEnabled(!global.IsotopeAudio.enabled);
      syncAudioUI();
    });
  }

  function startAnimationLoop() {
    let lastTime = performance.now();
    function frame(now) {
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;

      if (state.activeScreen === "game" && !state.paused) {
        if (!state.failed && !state.lockedLevels.has(getCurrentLevel()?.id)) {
          state.levelElapsedSec += dt;
        }
        const dir = (state.heldKeys.has("inc") ? 1 : 0) - (state.heldKeys.has("dec") ? 1 : 0);
        if (state.labRenderer && document.activeElement === dom.labCanvas) {
          state.labRenderer.setPlayerMoveDir(dir);
        } else {
          if (state.labRenderer) state.labRenderer.setPlayerMoveDir(0);
          if (dir !== 0) {
            const rate = state.shiftHeld ? 26 : 8;
            setPotentiometerValue(state.potentiometerValue + dir * rate * dt);
          }
        }
        state.driftPhase += dt * 1.2;
        renderTelemetry();
        if (state.labRenderer) {
          state.labRenderer.step(dt);
          state.labRenderer.render();
        }
      }
      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  }

  async function init() {
    cacheDom();
    state.levels = await global.IsotopeLevels.loadLevels();
    loadProgress();
    if (dom.labCanvas && global.LabCanvasRenderer) {
      state.labRenderer = new global.LabCanvasRenderer(dom.labCanvas);
      state.labRenderer.onIsotopeCatch = (amount) => {
        if (state.failed || state.paused || state.activeScreen !== "game") return;
        state.successfulActions += 1;
        setPotentiometerValue(state.potentiometerValue + amount);
        global.IsotopeAudio.playTone(587.33, 0.08, "sine", 0.06);
        dom.feedbackLog.textContent = `Isotope caught! Potentiometer increased by +${amount.toFixed(1)} mV → ${state.potentiometerValue.toFixed(1)} mV.`;
      };
      state.labRenderer.onHazardHit = (damage, type) => {
        if (state.failed || state.activeScreen !== "game") return;
        state.integrity = Math.max(0, state.integrity - damage);
        global.IsotopeAudio.playError();
        if (state.integrity <= 0) {
          state.failed = true;
          if (dom.failSummary) {
            dom.failSummary.textContent = `Level ${state.currentLevelIndex + 1} failed (${type} hazard). Total Score: ${state.score}.`;
          }
          if (dom.failOverlay) dom.failOverlay.classList.remove("hidden");
          dom.feedbackLog.textContent = `Containment breach caused by ${type} decay hazard!`;
        } else {
          dom.feedbackLog.textContent = `Hazard hit (${type}): shielding at ${state.integrity}%.`;
        }
        renderTelemetry();
      };
    }
    bindMenuEvents();
    bindGameEvents();
    syncAudioUI();
    syncGridUI();
    setPotentiometerValue(0, false);
    renderLevel();
    startAnimationLoop();
    dom.btnPlay.focus();
  }

  document.addEventListener("DOMContentLoaded", init);
})(window);
