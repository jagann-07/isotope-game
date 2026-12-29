/**
 * Audio feedback manager using Web Audio API.
 * Supports mute toggling without external audio file dependencies.
 */
(function (global) {
  class SoundManager {
    constructor() {
      this.enabled = true;
      this.ctx = null;
    }

    ensureContext() {
      if (!this.enabled) return null;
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
