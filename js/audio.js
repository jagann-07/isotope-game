/**
 * Audio feedback manager using Web Audio API.
 * Supports mute toggling without external audio file dependencies.
 */
(function (global) {
  class SoundManager {
    constructor() {
      this.enabled = true;
      this.musicEnabled = true;
      this.ctx = null;
      this.ambientNodes = null;
    }

    ensureContext() {
      if (!this.enabled && !this.musicEnabled) return null;
      if (!this.ctx) {
        const AudioCtx = global.AudioContext || global.webkitAudioContext;
        if (AudioCtx) {
          this.ctx = new AudioCtx();
        }
      }
      if (this.ctx && this.ctx.state === "suspended") {
        this.ctx.resume().catch(() => {});
      }
      return this.ctx;
    }

    setEnabled(value) {
      this.enabled = Boolean(value);
      if (!this.enabled) {
        this.stopAmbient();
      } else if (this.musicEnabled) {
        this.startAmbient();
      }
    }

    setMusicEnabled(value) {
      this.musicEnabled = Boolean(value);
      if (this.musicEnabled && this.enabled) {
        this.startAmbient();
      } else {
        this.stopAmbient();
      }
    }

    startAmbient() {
      if (!this.enabled || !this.musicEnabled || this.ambientNodes) return;
      const ctx = this.ensureContext();
      if (!ctx) return;

      const osc1 = ctx.createOscillator();
      const osc2 = ctx.createOscillator();
      const gain = ctx.createGain();
      osc1.type = "sine";
      osc2.type = "triangle";
      osc1.frequency.setValueAtTime(55, ctx.currentTime);
      osc2.frequency.setValueAtTime(110.5, ctx.currentTime);
      gain.gain.setValueAtTime(0.015, ctx.currentTime);

      osc1.connect(gain);
      osc2.connect(gain);
      gain.connect(ctx.destination);
      osc1.start();
      osc2.start();
      this.ambientNodes = { osc1, osc2, gain };
    }

    stopAmbient() {
      if (!this.ambientNodes) return;
      try {
        this.ambientNodes.osc1.stop();
        this.ambientNodes.osc2.stop();
      } catch (_err) {
        // Ignore already-stopped nodes
      }
      this.ambientNodes = null;
    }

    playTone(frequency, duration, type = "sine", gainLevel = 0.06) {
      const ctx = this.ensureContext();
      if (!ctx) return;

      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = type;
      osc.frequency.setValueAtTime(frequency, now);

      gain.gain.setValueAtTime(gainLevel, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start(now);
      osc.stop(now + duration);
    }

    playTick(value) {
      const freq = 240 + (value / 100) * 320;
      this.playTone(freq, 0.03, "triangle", 0.03);
    }

    playLock() {
      this.playTone(523.25, 0.12, "sine", 0.07);
      setTimeout(() => this.playTone(659.25, 0.14, "sine", 0.07), 90);
      setTimeout(() => this.playTone(783.99, 0.22, "sine", 0.08), 180);
    }

    playError() {
      this.playTone(180, 0.16, "sawtooth", 0.05);
    }
  }

  global.IsotopeAudio = new SoundManager();
})(window);
