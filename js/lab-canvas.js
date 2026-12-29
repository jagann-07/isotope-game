/**
 * Responsive HTML5 Canvas renderer for the Isotope Laboratory environment:
 * - Game boundaries & containment frame
 * - Cyclotron chamber with orbiting isotope particles
 * - Twin motors (left & right drive units)
 * - Central potentiometer & power conduits
 */
(function (global) {
  const WORLD_W = 800;
  const WORLD_H = 450;
  const BOUNDS = { left: 28, right: 772, top: 24, bottom: 426 };
  const MAX_MOTOR_RPM = 1800;

  class LabCanvasRenderer {
    constructor(canvas) {
      this.canvas = canvas;
      this.ctx = canvas.getContext("2d");
      this.dpr = Math.min(global.devicePixelRatio || 1, 2);
      this.width = WORLD_W;
      this.height = WORLD_H;

      this.time = 0;
      this.hoveredComponent = null;
      this.pulseTimer = 0;
      this.motors = {
        A: { voltage: 100, enabled: true, direction: 1, currentRpm: 0, angle: 0, pistonPhase: 0 },
        B: { voltage: 0, enabled: true, direction: 1, currentRpm: 0, angle: 0, pistonPhase: 0 }
      };
      this.state = {
        potentiometerValue: 0,
        measuredPotential: 0,
        targetVoltage: 42,
        tolerance: 2.5,
        stability: 0,
        totalResistanceK: 10,
        r1K: 0,
        r2K: 10,
        frictionMode: "high",
        inTolerance: false,
        isLocked: false,
        isotope: "Cs-137",
        color: "#38bdf8"
      };

      this.particles = Array.from({ length: 14 }, (_, i) => ({
        angle: (i / 14) * Math.PI * 2,
        radius: 26 + (i % 4) * 14,
        speed: 0.9 + (i % 3) * 0.35,
        size: 2.2 + (i % 2) * 1.1
      }));
      this.decayParticles = [];
      this.emissionTimer = 0;
      this.hitFlashTimer = 0;
      this.catchFlashTimer = 0;
      this.onHazardHit = null;
      this.onIsotopeCatch = null;

      // Playable lab collector character
      this.player = {
        x: 400,
        y: 392,
        w: 44,
        h: 34,
        vx: 0,
        speed: 320,
        facing: 1,
        targetX: null,
        caughtCount: 0
      };
      this.catchableIsotopes = [];
      this.isotopeSpawnTimer = 0;

      this.handleResize = this.resize.bind(this);
      this.observer = new ResizeObserver(this.handleResize);
      this.observer.observe(this.canvas.parentElement || this.canvas);
      this.resize();
    }

    resize() {
      const parent = this.canvas.parentElement;
      if (!parent) return;
      const rect = parent.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;

      this.dpr = Math.min(global.devicePixelRatio || 1, 2);
      this.width = rect.width;
      this.height = rect.height;
      this.canvas.width = Math.round(rect.width * this.dpr);
      this.canvas.height = Math.round(rect.height * this.dpr);
    }

    updateState(nextState) {
      if (nextState.motorA) {
        Object.assign(this.motors.A, nextState.motorA);
      }
      if (nextState.motorB) {
        Object.assign(this.motors.B, nextState.motorB);
      }
      Object.assign(this.state, nextState);
    }

    getMotorRpm(key) {
      return Math.round(this.motors[key]?.currentRpm || 0);
    }

    getParticleCount() {
      return this.decayParticles.length;
    }

    setHoveredComponent(name) {
      this.hoveredComponent = name;
    }

    triggerPulse() {
      this.pulseTimer = 0.45;
      this.spawnDecayBurst(10);
    }

    triggerLevelComplete() {
      this.pulseTimer = 0.85;
      this.spawnDecayBurst(24);
    }

    spawnDecayParticle() {
      if (this.decayParticles.length >= 64) return;
      const angle = Math.random() * Math.PI * 2;
      const types = ["alpha", "beta", "gamma"];
      const type = types[Math.floor(Math.random() * types.length)];
      const speed = type === "alpha" ? 72 : type === "beta" ? 128 : 185;
      const lifetime = type === "alpha" ? 2.6 : type === "beta" ? 2.0 : 1.3;
      const size = type === "alpha" ? 4.2 : type === "beta" ? 2.8 : 2.0;

      this.decayParticles.push({
        x: 400 + Math.cos(angle) * 14,
        y: 148 + Math.sin(angle) * 14,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        age: 0,
        lifetime,
        size,
        type,
        color: type === "alpha" ? "#facc15" : type === "beta" ? this.state.color : "#f8fafc"
      });
    }

    spawnDecayBurst(count) {
      for (let i = 0; i < count; i++) {
        this.spawnDecayParticle();
      }
    }

    clientToWorld(clientX, clientY) {
      const rect = this.canvas.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return null;
      const scale = Math.min(rect.width / WORLD_W, rect.height / WORLD_H);
      const offsetX = (rect.width - WORLD_W * scale) / 2;
      const offsetY = (rect.height - WORLD_H * scale) / 2;
      return {
        x: (clientX - rect.left - offsetX) / scale,
        y: (clientY - rect.top - offsetY) / scale
      };
    }

    getComponentAt(clientX, clientY) {
      const pt = this.clientToWorld(clientX, clientY);
      if (!pt) return null;

      if (Math.hypot(pt.x - 400, pt.y - 326) <= 68) return "potentiometer";
      if (Math.hypot(pt.x - 400, pt.y - 148) <= 86) return "cyclotron";
      if (pt.x >= 82 && pt.x <= 194 && pt.y >= 194 && pt.y <= 306) return "motorA";
      if (pt.x >= 606 && pt.x <= 718 && pt.y >= 194 && pt.y <= 306) return "motorB";
      return null;
    }

    getPotentiometerAngleDeg(clientX, clientY) {
      const pt = this.clientToWorld(clientX, clientY);
      if (!pt) return null;
      const rad = Math.atan2(pt.y - 326, pt.x - 400);
      let deg = (rad * 180) / Math.PI + 90;
      if (deg > 180) deg -= 360;
      return deg;
    }

    setPlayerMoveDir(dir) {
      this.playerInputDir = dir;
    }

    setPlayerTargetX(clientX) {
      const pt = this.clientToWorld(clientX, 0);
      if (!pt) return;
      this.player.targetX = Math.max(BOUNDS.left + 26, Math.min(BOUNDS.right - 26, pt.x));
    }

    clearPlayerTarget() {
      this.player.targetX = null;
    }

    spawnCatchableIsotope() {
      if (this.catchableIsotopes.length >= 8) return;
      const spreadX = (Math.random() - 0.5) * 620;
      const x = Math.max(BOUNDS.left + 24, Math.min(BOUNDS.right - 24, 400 + spreadX));
      const isHazard = Math.random() < 0.18;
      const roll = Math.random();
      const value = isHazard ? 0 : roll < 0.25 ? 5.0 : roll < 0.7 ? 2.5 : 1.5;
      this.catchableIsotopes.push({
        x,
        y: BOUNDS.top + 18,
        vy: isHazard ? 115 : 85 + Math.random() * 45,
        r: isHazard ? 11 : value >= 5 ? 13 : 10,
        value,
        isHazard,
        color: isHazard ? "#f43f5e" : value >= 5 ? "#facc15" : "#4ade80",
        label: isHazard ? "!" : `+${value.toFixed(1)}`
      });
    }

    step(dt) {
      this.time += dt;
      if (this.pulseTimer > 0) {
        this.pulseTimer = Math.max(0, this.pulseTimer - dt);
      }
      if (this.hitFlashTimer > 0) {
        this.hitFlashTimer = Math.max(0, this.hitFlashTimer - dt);
      }
      if (this.catchFlashTimer > 0) {
        this.catchFlashTimer = Math.max(0, this.catchFlashTimer - dt);
      }

      // Move playable lab collector character
      const isZeroFriction = this.state.frictionMode === "zero";
      const moveSpeed = isZeroFriction ? 420 : 300;
      if (this.playerInputDir) {
        this.player.targetX = null;
        this.player.vx = this.playerInputDir * moveSpeed;
        this.player.facing = this.playerInputDir > 0 ? 1 : -1;
      } else if (this.player.targetX !== null) {
        const dx = this.player.targetX - this.player.x;
        if (Math.abs(dx) > 4) {
          this.player.vx = Math.sign(dx) * Math.min(moveSpeed, Math.abs(dx) * 8);
          this.player.facing = dx > 0 ? 1 : -1;
        } else {
          this.player.vx = 0;
        }
      } else {
        const stopDrag = isZeroFriction ? 0.9 : 12.0;
        this.player.vx *= Math.exp(-stopDrag * dt);
      }
      this.player.x = Math.max(
        BOUNDS.left + 26,
        Math.min(BOUNDS.right - 26, this.player.x + this.player.vx * dt)
      );

      // Spawn and update catchable isotope orbs
      this.isotopeSpawnTimer += dt;
      if (this.isotopeSpawnTimer >= 1.15 && !this.state.isLocked) {
        this.isotopeSpawnTimer = 0;
        this.spawnCatchableIsotope();
      }
      for (let i = this.catchableIsotopes.length - 1; i >= 0; i--) {
        const iso = this.catchableIsotopes[i];
        iso.y += iso.vy * dt;

        // Check catch collision with character's collector dish
        const dx = iso.x - this.player.x;
        const dy = iso.y - (this.player.y - 16);
        if (Math.abs(dx) < 30 + iso.r && Math.abs(dy) < 18 + iso.r) {
          if (iso.isHazard) {
            this.hitFlashTimer = 0.25;
            if (typeof this.onHazardHit === "function") {
              this.onHazardHit(10, "volatile");
            }
          } else {
            this.catchFlashTimer = 0.25;
            this.player.caughtCount += 1;
            if (typeof this.onIsotopeCatch === "function") {
              this.onIsotopeCatch(iso.value);
            }
          }
          this.catchableIsotopes.splice(i, 1);
          continue;
        }

        if (iso.y - iso.r > BOUNDS.bottom) {
          this.catchableIsotopes.splice(i, 1);
        }
      }

      // Independent motor inertia, friction damping, rotation, and linear actuator movement
      const rpmScale = isZeroFriction ? 1.0 : 0.68;
      const damping = isZeroFriction ? 0.45 : 9.0;

      for (const m of [this.motors.A, this.motors.B]) {
        const targetRpm = m.enabled
          ? (Math.max(0, Math.min(100, m.voltage)) / 100) * MAX_MOTOR_RPM * rpmScale * m.direction
          : 0;
        const smoothing = 1 - Math.exp(-damping * dt);
        m.currentRpm += (targetRpm - m.currentRpm) * smoothing;

        const radPerSec = (m.currentRpm / 60) * Math.PI * 0.45;
        m.angle += radPerSec * dt;
        m.pistonPhase += radPerSec * 1.4 * dt;
      }

      const particleSpeedBoost = this.state.isLocked
        ? 1.8
        : this.state.inTolerance
          ? 1.4
          : 0.8 + (this.state.stability / 100) * 0.8;

      for (const p of this.particles) {
        p.angle = (p.angle + dt * p.speed * particleSpeedBoost) % (Math.PI * 2);
      }

      // Radioactive decay particle emission rate responds to stability & voltage
      const emitInterval = this.state.isLocked ? 0.32 : Math.max(0.08, 0.24 - (this.state.measuredPotential / 100) * 0.12);
      this.emissionTimer += dt;
      if (this.emissionTimer >= emitInterval) {
        this.emissionTimer = 0;
        this.spawnDecayParticle();
      }

      // Update decay particles with lifetime, motor deflection, and lab boundary collisions
      for (let i = this.decayParticles.length - 1; i >= 0; i--) {
        const dp = this.decayParticles[i];
        dp.age += dt;
        if (dp.age >= dp.lifetime) {
          this.decayParticles.splice(i, 1);
          continue;
        }

        // High friction gently slows radioactive particles
        if (isZeroFriction === false) {
          const drag = Math.exp(-0.55 * dt);
          dp.vx *= drag;
          dp.vy *= drag;
        }

        // Twin motor electromagnetic deflection
        const motorNodes = [
          { x: 138, y: 245, m: this.motors.A },
          { x: 662, y: 245, m: this.motors.B }
        ];
        for (const node of motorNodes) {
          const dx = dp.x - node.x;
          const dy = dp.y - node.y;
          const dist = Math.hypot(dx, dy);
          if (dist < 85 && dist > 1) {
            const strength = (node.m.currentRpm / MAX_MOTOR_RPM) * 140 * (1 - dist / 85);
            // Tangential deflection force from spinning motor field
            dp.vx += (-dy / dist) * strength * dt;
            dp.vy += (dx / dist) * strength * dt;
          }
        }

        dp.x += dp.vx * dt;
        dp.y += dp.vy * dt;

        // Clamp max particle speed to prevent tunneling across all levels
        const speed = Math.hypot(dp.vx, dp.vy);
        if (speed > 240) {
          dp.vx = (dp.vx / speed) * 240;
          dp.vy = (dp.vy / speed) * 240;
        }

        // Solid circle-vs-AABB collision against Twin Motor housings
        const motorBoxes = [
          { left: 82, right: 194, top: 189, bottom: 301 },
          { left: 606, right: 718, top: 189, bottom: 301 }
        ];
        for (const box of motorBoxes) {
          const closestX = Math.max(box.left, Math.min(dp.x, box.right));
          const closestY = Math.max(box.top, Math.min(dp.y, box.bottom));
          const cdx = dp.x - closestX;
          const cdy = dp.y - closestY;
          const cdist = Math.hypot(cdx, cdy);
          if (cdist < dp.size) {
            const nx = cdist > 0.001 ? cdx / cdist : 1;
            const ny = cdist > 0.001 ? cdy / cdist : 0;
            dp.x = closestX + nx * dp.size;
            dp.y = closestY + ny * dp.size;
            const dot = dp.vx * nx + dp.vy * ny;
            if (dot < 0) {
              dp.vx = (dp.vx - 2 * dot * nx) * 0.8;
              dp.vy = (dp.vy - 2 * dot * ny) * 0.8;
            }
          }
        }

        // Collision detection: hazard particles striking central potentiometer
        const potDist = Math.hypot(dp.x - 400, dp.y - 326);
        if (!this.state.isLocked && dp.age > 0.35 && potDist < 56 + dp.size) {
          this.hitFlashTimer = 0.25;
          const damage = dp.type === "alpha" ? 8 : dp.type === "beta" ? 5 : 3;
          if (typeof this.onHazardHit === "function") {
            this.onHazardHit(damage, dp.type);
          }
          this.decayParticles.splice(i, 1);
          continue;
        }

        // Bounce cleanly off laboratory boundaries
        if (dp.x - dp.size < BOUNDS.left) {
          dp.x = BOUNDS.left + dp.size;
          dp.vx = Math.abs(dp.vx) * 0.75;
        } else if (dp.x + dp.size > BOUNDS.right) {
          dp.x = BOUNDS.right - dp.size;
          dp.vx = -Math.abs(dp.vx) * 0.75;
        }
        if (dp.y - dp.size < BOUNDS.top) {
          dp.y = BOUNDS.top + dp.size;
          dp.vy = Math.abs(dp.vy) * 0.75;
        } else if (dp.y + dp.size > BOUNDS.bottom) {
          dp.y = BOUNDS.bottom - dp.size;
          dp.vy = -Math.abs(dp.vy) * 0.75;
        }
      }
    }

    render() {
      const ctx = this.ctx;
      if (!ctx) return;

      ctx.save();
      ctx.scale(this.dpr, this.dpr);
      ctx.clearRect(0, 0, this.width, this.height);

      // Fit logical 800x450 world cleanly inside responsive canvas
      const scale = Math.min(this.width / WORLD_W, this.height / WORLD_H);
      const offsetX = (this.width - WORLD_W * scale) / 2;
      const offsetY = (this.height - WORLD_H * scale) / 2;

      ctx.translate(offsetX, offsetY);
      ctx.scale(scale, scale);

      // Clip all rendering strictly to game boundaries
      ctx.beginPath();
      ctx.rect(0, 0, WORLD_W, WORLD_H);
      ctx.clip();

      this.drawLabFloorAndBoundaries(ctx);
      this.drawConduits(ctx);
      this.drawCyclotronChamber(ctx, 400, 148);
      this.drawTwinMotor(ctx, 138, 245, "MOTOR A", this.motors.A, "motorA");
      this.drawTwinMotor(ctx, 662, 245, "MOTOR B", this.motors.B, "motorB");
      this.drawCentralPotentiometer(ctx, 400, 326);
      this.drawCatchableIsotopes(ctx);
      this.drawPlayerCharacter(ctx);
      this.drawDecayParticles(ctx);
      this.drawPerimeterInstruments(ctx);

      ctx.restore();
    }

    drawLabFloorAndBoundaries(ctx) {
      // Subtle floor grid inside boundaries
      ctx.strokeStyle = "rgba(56, 189, 248, 0.08)";
      ctx.lineWidth = 1;
      for (let x = BOUNDS.left; x <= BOUNDS.right; x += 32) {
        ctx.beginPath();
        ctx.moveTo(x, BOUNDS.top);
        ctx.lineTo(x, BOUNDS.bottom);
        ctx.stroke();
      }
      for (let y = BOUNDS.top; y <= BOUNDS.bottom; y += 32) {
        ctx.beginPath();
        ctx.moveTo(BOUNDS.left, y);
        ctx.lineTo(BOUNDS.right, y);
        ctx.stroke();
      }

      // Outer containment boundary frame
      ctx.strokeStyle = "#334155";
      ctx.lineWidth = 3;
      ctx.strokeRect(
        BOUNDS.left,
        BOUNDS.top,
        BOUNDS.right - BOUNDS.left,
        BOUNDS.bottom - BOUNDS.top
      );

      // Corner boundary brackets
      const c = 16;
      ctx.strokeStyle = this.state.isLocked ? "#4ade80" : "#38bdf8";
      ctx.lineWidth = 2.5;
      const corners = [
        [BOUNDS.left, BOUNDS.top, 1, 1],
        [BOUNDS.right, BOUNDS.top, -1, 1],
        [BOUNDS.left, BOUNDS.bottom, 1, -1],
        [BOUNDS.right, BOUNDS.bottom, -1, -1]
      ];
      for (const [x, y, dx, dy] of corners) {
        ctx.beginPath();
        ctx.moveTo(x, y + dy * c);
        ctx.lineTo(x, y);
        ctx.lineTo(x + dx * c, y);
        ctx.stroke();
      }
    }

    drawConduits(ctx) {
      const activeColor = this.state.isLocked
        ? "#4ade80"
        : this.state.inTolerance
          ? "#facc15"
          : this.state.color;

      const paths = [
        // Left motor to central potentiometer
        [
          [194, 268],
          [285, 268],
          [325, 326]
        ],
        // Right motor to central potentiometer
        [
          [606, 268],
          [515, 268],
          [475, 326]
        ],
        // Central potentiometer up to cyclotron
        [
          [400, 266],
          [400, 224]
        ]
      ];

      for (const pts of paths) {
        ctx.strokeStyle = "#1e293b";
        ctx.lineWidth = 8;
        ctx.lineCap = "round";
        ctx.lineJoin = "round";
        ctx.beginPath();
        pts.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
        ctx.stroke();

        ctx.strokeStyle = activeColor;
        ctx.globalAlpha = 0.45 + 0.35 * Math.sin(this.time * 4);
        ctx.lineWidth = 2.5;
        ctx.stroke();
        ctx.globalAlpha = 1;
      }
    }

    drawCyclotronChamber(ctx, cx, cy) {
      const radius = 84;
      const accent = this.state.isLocked ? "#4ade80" : this.state.color;

      // Outer magnetic housing
      ctx.fillStyle = "#0b1222";
      ctx.strokeStyle = this.hoveredComponent === "cyclotron" ? "#7dd3fc" : "#475569";
      ctx.lineWidth = this.hoveredComponent === "cyclotron" ? 4.5 : 4;
      ctx.beginPath();
      ctx.arc(cx, cy, radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      if (this.pulseTimer > 0) {
        ctx.strokeStyle = accent;
        ctx.globalAlpha = this.pulseTimer * 1.5;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(cx, cy, radius + (0.45 - this.pulseTimer) * 28, 0, Math.PI * 2);
        ctx.stroke();
        ctx.globalAlpha = 1;
      }

      // Dual Dee electrodes
      ctx.fillStyle = "rgba(30, 41, 59, 0.9)";
      ctx.strokeStyle = accent;
      ctx.lineWidth = 1.5;

      // Left Dee
      ctx.beginPath();
      ctx.arc(cx - 5, cy, radius - 14, Math.PI * 0.5, Math.PI * 1.5);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Right Dee
      ctx.beginPath();
      ctx.arc(cx + 5, cy, radius - 14, -Math.PI * 0.5, Math.PI * 0.5);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Orbiting isotope particles (clamped strictly inside chamber)
      for (const p of this.particles) {
        const clampedR = Math.min(p.radius, radius - 18);
        const px = cx + Math.cos(p.angle) * clampedR;
        const py = cy + Math.sin(p.angle) * clampedR;

        ctx.fillStyle = accent;
        ctx.beginPath();
        ctx.arc(px, py, p.size, 0, Math.PI * 2);
        ctx.fill();
      }

      // Central isotope plasma core
      const pulse = 10 + Math.sin(this.time * 5) * 2;
      const grad = ctx.createRadialGradient(cx, cy, 2, cx, cy, pulse * 2.2);
      grad.addColorStop(0, "#f8fafc");
      grad.addColorStop(0.4, accent);
      grad.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(cx, cy, pulse * 2.2, 0, Math.PI * 2);
      ctx.fill();

      // Chamber label
      ctx.fillStyle = "#94a3b8";
      ctx.font = "600 11px Segoe UI, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(`CYCLOTRON CHAMBER // ${this.state.isotope}`, cx, cy - radius - 10);
    }

    drawTwinMotor(ctx, cx, cy, label, motor, key) {
      const r = 46;
      const isHovered = this.hoveredComponent === key;
      const activeRatio = Math.min(1, Math.abs(motor.currentRpm) / MAX_MOTOR_RPM);
      const motorColor = !motor.enabled
        ? "#64748b"
        : motor.direction < 0
          ? "#facc15"
          : this.state.isLocked
            ? "#4ade80"
            : "#38bdf8";

      // Motor casing
      ctx.fillStyle = "#111827";
      ctx.strokeStyle = isHovered ? "#7dd3fc" : "#475569";
      ctx.lineWidth = isHovered ? 3.5 : 3;
      ctx.beginPath();
      ctx.roundRect(cx - 56, cy - 56, 112, 112, 14);
      ctx.fill();
      ctx.stroke();

      // Status LED
      ctx.fillStyle = motor.enabled ? motorColor : "#334155";
      ctx.beginPath();
      ctx.arc(cx + 42, cy - 42, 4, 0, Math.PI * 2);
      ctx.fill();

      // Rotor ring
      ctx.strokeStyle = "#334155";
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(cx, cy - 4, r - 10, 0, Math.PI * 2);
      ctx.stroke();

      // Spinning blades driven by motor.angle
      ctx.save();
      ctx.translate(cx, cy - 4);
      ctx.rotate(motor.angle);
      ctx.strokeStyle = motorColor;
      ctx.lineWidth = 3;
      for (let i = 0; i < 4; i++) {
        ctx.rotate(Math.PI / 2);
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(r - 16, 0);
        ctx.stroke();
      }
      ctx.restore();

      // Hub
      ctx.fillStyle = "#1e293b";
      ctx.strokeStyle = "#94a3b8";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(cx, cy - 4, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Linear actuator piston bar (bounded strictly between friction damper pads)
      const trackW = 76;
      const isZeroFriction = this.state.frictionMode === "zero";
      const padInset = isZeroFriction ? 2 : 12;
      const maxPistonTravel = trackW / 2 - padInset - 8;
      const rawOffset = Math.sin(motor.pistonPhase) * 26 * activeRatio;
      const pistonX = cx + Math.max(-maxPistonTravel, Math.min(maxPistonTravel, rawOffset));
      ctx.fillStyle = "#0f172a";
      ctx.fillRect(cx - trackW / 2, cy + 38, trackW, 8);

      // Friction damper obstacle pads (clamp inward on HIGH friction, retract on ZERO)
      ctx.fillStyle = isZeroFriction ? "rgba(56, 189, 248, 0.35)" : "rgba(250, 204, 21, 0.85)";
      ctx.fillRect(cx - trackW / 2, cy + 36, padInset, 12);
      ctx.fillRect(cx + trackW / 2 - padInset, cy + 36, padInset, 12);

      ctx.fillStyle = motorColor;
      ctx.fillRect(pistonX - 8, cy + 37, 16, 10);

      // Motor label & live voltage/RPM
      ctx.fillStyle = "#f8fafc";
      ctx.font = "600 11px Segoe UI, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(label, cx, cy + 72);

      ctx.fillStyle = "#94a3b8";
      ctx.font = "600 10px Segoe UI, sans-serif";
      const dirTag = motor.direction > 0 ? "FWD" : "REV";
      ctx.fillText(
        `${motor.voltage.toFixed(1)} mV · ${Math.abs(Math.round(motor.currentRpm))} RPM (${dirTag})`,
        cx,
        cy + 86
      );
    }

    drawCentralPotentiometer(ctx, cx, cy) {
      const r = 56;
      const startAngle = Math.PI * 0.75;
      const endAngle = Math.PI * 2.25;
      const sweep = endAngle - startAngle;

      // Console base
      ctx.fillStyle = this.hitFlashTimer > 0 ? "#450a0a" : "#0f172a";
      ctx.strokeStyle = this.hitFlashTimer > 0
        ? "#f43f5e"
        : this.hoveredComponent === "potentiometer"
          ? "#7dd3fc"
          : "#475569";
      ctx.lineWidth = this.hoveredComponent === "potentiometer" ? 3.5 : 3;
      ctx.beginPath();
      ctx.arc(cx, cy, r + 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Background arc
      ctx.strokeStyle = "#1e293b";
      ctx.lineWidth = 8;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.arc(cx, cy, r - 4, startAngle, endAngle);
      ctx.stroke();

      // Target marker arc
      const targetRatio = Math.min(1, Math.max(0, this.state.targetVoltage / 100));
      const targetAngle = startAngle + targetRatio * sweep;
      ctx.strokeStyle = "rgba(74, 222, 128, 0.7)";
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.arc(cx, cy, r - 4, targetAngle - 0.06, targetAngle + 0.06);
      ctx.stroke();

      // Active value arc
      const valRatio = Math.min(1, Math.max(0, this.state.measuredPotential / 100));
      const valAngle = startAngle + valRatio * sweep;
      ctx.strokeStyle = this.state.isLocked ? "#4ade80" : "#38bdf8";
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(cx, cy, r - 4, startAngle, valAngle);
      ctx.stroke();

      // Wiper needle & contact tip
      const tipX = cx + Math.cos(valAngle) * (r - 12);
      const tipY = cy + Math.sin(valAngle) * (r - 12);
      ctx.strokeStyle = "#f8fafc";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(tipX, tipY);
      ctx.stroke();

      ctx.fillStyle = this.state.isLocked ? "#4ade80" : "#38bdf8";
      ctx.beginPath();
      ctx.arc(tipX, tipY, 4, 0, Math.PI * 2);
      ctx.fill();

      // Center cap
      ctx.fillStyle = "#334155";
      ctx.beginPath();
      ctx.arc(cx, cy, 8, 0, Math.PI * 2);
      ctx.fill();

      // Readout & resistance distribution text
      ctx.fillStyle = "#f8fafc";
      ctx.font = "700 13px Segoe UI, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(`${this.state.measuredPotential.toFixed(1)} mV`, cx, cy + r + 22);

      ctx.fillStyle = "#94a3b8";
      ctx.font = "600 10.5px Segoe UI, sans-serif";
      ctx.fillText(
        `R1: ${this.state.r1K.toFixed(2)} kΩ  |  R2: ${this.state.r2K.toFixed(2)} kΩ`,
        cx,
        cy + r + 38
      );
    }

    drawCatchableIsotopes(ctx) {
      for (const iso of this.catchableIsotopes) {
        ctx.save();
        ctx.globalAlpha = 0.28;
        ctx.fillStyle = iso.color;
        ctx.beginPath();
        ctx.arc(iso.x, iso.y, iso.r * 1.9, 0, Math.PI * 2);
        ctx.fill();

        ctx.globalAlpha = 1;
        ctx.fillStyle = iso.color;
        ctx.strokeStyle = "#f8fafc";
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(iso.x, iso.y, iso.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = "#090d16";
        ctx.font = "700 9px Segoe UI, sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(iso.label, iso.x, iso.y);
        ctx.restore();
      }
    }

    drawPlayerCharacter(ctx) {
      const p = this.player;
      const dishColor = this.catchFlashTimer > 0
        ? "#4ade80"
        : this.hitFlashTimer > 0
          ? "#f43f5e"
          : "#38bdf8";

      ctx.save();
      ctx.translate(p.x, p.y);

      // Magnetic collector dish above character
      ctx.strokeStyle = dishColor;
      ctx.lineWidth = 4;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.arc(0, -18, 24, Math.PI * 0.12, Math.PI * 0.88);
      ctx.stroke();

      // Collector glow beam
      ctx.fillStyle = this.catchFlashTimer > 0
        ? "rgba(74, 222, 128, 0.28)"
        : "rgba(56, 189, 248, 0.14)";
      ctx.beginPath();
      ctx.moveTo(-22, -16);
      ctx.lineTo(22, -16);
      ctx.lineTo(14, -4);
      ctx.lineTo(-14, -4);
      ctx.closePath();
      ctx.fill();

      // Character chassis / lab suit
      ctx.fillStyle = "#1e293b";
      ctx.strokeStyle = dishColor;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(-16, -6, 32, 24, 8);
      ctx.fill();
      ctx.stroke();

      // Visor eyes facing movement direction
      ctx.fillStyle = "#e0f2fe";
      const eyeX = p.facing * 4;
      ctx.beginPath();
      ctx.arc(eyeX - 5, 4, 2.5, 0, Math.PI * 2);
      ctx.arc(eyeX + 5, 4, 2.5, 0, Math.PI * 2);
      ctx.fill();

      // Wheels / hover pads
      ctx.fillStyle = "#475569";
      ctx.fillRect(-14, 18, 10, 5);
      ctx.fillRect(4, 18, 10, 5);
      ctx.restore();
    }

    drawDecayParticles(ctx) {
      for (const dp of this.decayParticles) {
        const lifeRatio = Math.max(0, 1 - dp.age / dp.lifetime);
        const r = Math.max(0.8, dp.size * (0.45 + lifeRatio * 0.55));

        // Soft decay glow halo
        ctx.save();
        ctx.globalAlpha = lifeRatio * 0.35;
        ctx.fillStyle = dp.color;
        ctx.beginPath();
        ctx.arc(dp.x, dp.y, r * 2.4, 0, Math.PI * 2);
        ctx.fill();

        // Particle core
        ctx.globalAlpha = lifeRatio * 0.95;
        ctx.fillStyle = dp.color;
        ctx.beginPath();
        ctx.arc(dp.x, dp.y, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }

    drawPerimeterInstruments(ctx) {
      // Left & right vertical telemetry meters inside boundaries
      const bars = [
        { x: 52, y: 52, h: 120, ratio: this.state.measuredPotential / 100, label: "POT" },
        { x: 734, y: 52, h: 120, ratio: this.state.stability / 100, label: "STB" }
      ];

      for (const b of bars) {
        ctx.fillStyle = "#0f172a";
        ctx.strokeStyle = "#334155";
        ctx.lineWidth = 1.5;
        ctx.fillRect(b.x, b.y, 14, b.h);
        ctx.strokeRect(b.x, b.y, 14, b.h);

        const fillH = Math.max(0, Math.min(1, b.ratio)) * (b.h - 4);
        ctx.fillStyle = this.state.isLocked ? "#4ade80" : "#38bdf8";
        ctx.fillRect(b.x + 2, b.y + b.h - 2 - fillH, 10, fillH);

        ctx.fillStyle = "#94a3b8";
        ctx.font = "600 10px Segoe UI, sans-serif";
        ctx.textAlign = "center";
        ctx.fillText(b.label, b.x + 7, b.y + b.h + 14);
      }
    }
  }

  global.LabCanvasRenderer = LabCanvasRenderer;
})(window);
