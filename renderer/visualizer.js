// visualizer.js — Flowing sound wave visualizer with beat reactivity (BPM-driven)

class Visualizer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');

    this.scrollOffset = 0;
    this.running = false;
    this.idle = false;

    // Beat clock
    this.bpm = 120;
    this.lastBeatTime = 0;
    this.beatStrength = 0;
    this.beatFired = false;

    // Frequency bands — driven purely by BPM clock
    this.bass = 0;
    this.mid = 0;
    this.treble = 0;

    // Wave layers drawn back-to-front: { ampScale, freqScale, speedScale, phaseOffset, opacity }
    this.WAVES = [
      { ampScale: 0.40, freqScale: 1.4,  speedScale: 1.35, phaseOffset: Math.PI * 1.1,  opacity: 0.25 },
      { ampScale: 0.65, freqScale: 0.7,  speedScale: 0.65, phaseOffset: Math.PI * 0.5,  opacity: 0.45 },
      { ampScale: 1.0,  freqScale: 1.0,  speedScale: 1.0,  phaseOffset: 0,              opacity: 0.85 },
    ];

    // Particles — float around and react to beats
    this.particles = [];
    this.PARTICLE_COUNT = 55;

    this.width = 0;
    this.height = 0;
    window.addEventListener('resize', () => this.resize());
  }

  initParticles() {
    this.particles = [];
    for (let i = 0; i < this.PARTICLE_COUNT; i++) {
      this.particles.push(this.makeParticle());
    }
  }

  makeParticle(fromCenter = false) {
    const angle = Math.random() * Math.PI * 2;
    const speed = 0.6 + Math.random() * 1.2;   // actual flight speed
    return {
      x:        Math.random() * (this.width  || 380),
      y:        Math.random() * (this.height || 220),
      vx:       Math.cos(angle) * speed,
      vy:       Math.sin(angle) * speed,
      angle,
      speed,
      size:     Math.random() * 1.6 + 0.5,
      baseSize: Math.random() * 1.6 + 0.5,
      opacity:  Math.random() * 0.4 + 0.15,
      trail:    [],                            // last N positions
      trailLen: Math.floor(Math.random() * 6) + 4,
    };
  }

  resize() {
    const dpr = window.devicePixelRatio || 1;
    this.canvas.width  = this.canvas.offsetWidth  * dpr;
    this.canvas.height = this.canvas.offsetHeight * dpr;
    this.ctx.scale(dpr, dpr);
    this.width  = this.canvas.offsetWidth;
    this.height = this.canvas.offsetHeight;
  }


  updateBeatClock(now) {
    const beatInterval = 60000 / this.bpm;
    const elapsed = now - this.lastBeatTime;
    if (elapsed >= beatInterval) {
      this.lastBeatTime += Math.floor(elapsed / beatInterval) * beatInterval;
      this.beatStrength = 1.0;
      this.beatFired = true;
    } else {
      this.beatFired = false;
    }
    this.beatStrength *= 0.91;
    if (this.beatStrength < 0.002) this.beatStrength = 0;
  }

  waveY(x, centerY, amp, freqScale, speedScale, phaseOffset) {
    const f  = 0.013 * freqScale;
    const s  = speedScale;
    const y1 = Math.sin(x * f       + this.scrollOffset * s       + phaseOffset);
    const y2 = Math.sin(x * f * 1.6 + this.scrollOffset * s * 0.7 + phaseOffset + 1.3) * 0.4;
    const y3 = Math.sin(x * f * 0.5 + this.scrollOffset * s * 1.4 + phaseOffset + 2.7) * 0.2;
    return centerY + (y1 + y2 + y3) * amp;
  }

  drawWave(centerY, amp, freqScale, speedScale, phaseOffset, alpha, brightness) {
    const ctx = this.ctx;
    const w   = this.width;

    // Filled body
    ctx.beginPath();
    for (let x = 0; x <= w; x++) {
      const y = this.waveY(x, centerY, amp, freqScale, speedScale, phaseOffset);
      x === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
    }
    ctx.lineTo(w, centerY);
    ctx.lineTo(0, centerY);
    ctx.closePath();

    const grad = ctx.createLinearGradient(0, centerY - amp, 0, centerY + amp);
    grad.addColorStop(0,   `rgba(0, ${brightness}, 80, 0)`);
    grad.addColorStop(0.4, `rgba(0, ${brightness}, 80, ${alpha * 0.35})`);
    grad.addColorStop(0.5, `rgba(0, ${brightness}, 80, ${alpha * 0.08})`);
    grad.addColorStop(0.6, `rgba(0, ${brightness}, 80, ${alpha * 0.35})`);
    grad.addColorStop(1,   `rgba(0, ${brightness}, 80, 0)`);
    ctx.fillStyle = grad;
    ctx.fill();

    // Bright edge stroke
    ctx.beginPath();
    for (let x = 0; x <= w; x++) {
      const y = this.waveY(x, centerY, amp, freqScale, speedScale, phaseOffset);
      x === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
    }
    ctx.strokeStyle = `rgba(0, ${brightness}, 100, ${alpha})`;
    ctx.lineWidth   = 1.2 + this.beatStrength * 0.8;
    ctx.stroke();
  }

  draw() {
    this.ctx.clearRect(0, 0, this.width, this.height);
    const cy = this.height / 2;
    const baseAmp   = 5;
    const amp       = baseAmp + this.bass * 55 + this.beatStrength * 38;
    const brightness = Math.floor(140 + this.beatStrength * 110 + this.bass * 60);

    if (this.beatStrength > 0.04) {
      const grad = this.ctx.createRadialGradient(this.width / 2, cy, 0, this.width / 2, cy, this.width * 0.55);
      grad.addColorStop(0, `rgba(0, 230, 80, ${this.beatStrength * 0.06})`);
      grad.addColorStop(1, 'transparent');
      this.ctx.fillStyle = grad;
      this.ctx.fillRect(0, 0, this.width, this.height);
    }

    for (const w of this.WAVES) {
      this.drawWave(cy, amp * w.ampScale, w.freqScale, w.speedScale, w.phaseOffset, w.opacity, brightness);
    }

    // Particles drawn on top of waves
    const pBright = Math.floor(130 + this.beatStrength * 120);
    for (const p of this.particles) {
      // Draw trail first
      for (let i = 0; i < p.trail.length; i++) {
        const t = p.trail[i];
        const frac = i / p.trail.length;          // 0 = oldest, 1 = newest
        const tAlpha = p.opacity * frac * 0.5;
        const tSize  = p.size * frac * 0.7;
        if (tSize < 0.1) continue;
        this.ctx.beginPath();
        this.ctx.arc(t.x, t.y, tSize, 0, Math.PI * 2);
        this.ctx.fillStyle = `rgba(0, ${pBright}, 70, ${tAlpha})`;
        this.ctx.fill();
      }
      // Draw head
      this.ctx.beginPath();
      this.ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      this.ctx.fillStyle = `rgba(0, ${pBright}, 90, ${p.opacity + this.beatStrength * 0.2})`;
      this.ctx.fill();
      // Glow on beat
      if (this.beatStrength > 0.1) {
        this.ctx.beginPath();
        this.ctx.arc(p.x, p.y, p.size * 3.5, 0, Math.PI * 2);
        this.ctx.fillStyle = `rgba(0, ${pBright}, 80, ${this.beatStrength * 0.05})`;
        this.ctx.fill();
      }
    }
  }

  update(now) {
    this.updateBeatClock(now);

    // BPM-driven bands — no audio capture needed
    this.bass   = this.beatStrength * 0.7;
    this.mid    = this.beatStrength * 0.45;
    this.treble = this.beatStrength * 0.3;

    const flowSpeed = 0.022 + this.mid * 0.018 + this.treble * 0.012;
    this.scrollOffset += flowSpeed;

    this.updateParticles();
  }

  updateParticles() {
    for (const p of this.particles) {
      // Record trail
      p.trail.push({ x: p.x, y: p.y });
      if (p.trail.length > p.trailLen) p.trail.shift();

      // Gently steer — add small random turn to angle so path curves
      p.angle += (Math.random() - 0.5) * 0.08;

      // Beat burst: spike speed in current direction
      const boost = this.beatFired ? (2.5 + Math.random() * 2) : 0;
      const targetSpeed = p.speed + boost;

      // Lerp velocity toward angled direction at target speed
      const tx = Math.cos(p.angle) * targetSpeed;
      const ty = Math.sin(p.angle) * targetSpeed;
      p.vx += (tx - p.vx) * 0.08;
      p.vy += (ty - p.vy) * 0.08;

      // Mid-energy adds extra turbulence
      p.vx += (Math.random() - 0.5) * this.mid * 0.4;
      p.vy += (Math.random() - 0.5) * this.mid * 0.4;

      p.x += p.vx;
      p.y += p.vy;

      // Wrap edges — keeps particles flying continuously
      if (p.x < -20)              { p.x = this.width  + 20; p.trail = []; }
      if (p.x > this.width  + 20) { p.x = -20;              p.trail = []; }
      if (p.y < -20)              { p.y = this.height + 20; p.trail = []; }
      if (p.y > this.height + 20) { p.y = -20;              p.trail = []; }

      // Size: slightly larger on beat
      p.size = p.baseSize * (1 + this.beatStrength * 0.8);
    }
  }

  setIdle(isIdle) {
    this.idle = isIdle;
    if (isIdle) { this.bass = 0; this.mid = 0; this.treble = 0; this.beatStrength = 0; }
  }

  start() {
    if (this.running) return;
    this.running = true;
    this.resize();
    this.initParticles();
    this.lastBeatTime = performance.now();
    this.loop(performance.now());
  }

  stop() { this.running = false; }

  loop(now) {
    if (!this.running) return;

    if (this.idle) {
      this.scrollOffset += 0.008;
      this.ctx.clearRect(0, 0, this.width, this.height);
      const cy = this.height / 2;
      for (let i = 0; i < 3; i++) {
        const phase = i * Math.PI * 0.6;
        const yOff  = (i - 1) * (this.height * 0.22);
        this.ctx.beginPath();
        for (let x = 0; x <= this.width; x++) {
          const y = cy + yOff + Math.sin(x * 0.013 + this.scrollOffset * (0.6 + i * 0.2) + phase) * 5;
          x === 0 ? this.ctx.moveTo(x, y) : this.ctx.lineTo(x, y);
        }
        this.ctx.strokeStyle = `rgba(0, 180, 60, ${0.18 - i * 0.04})`;
        this.ctx.lineWidth = 1;
        this.ctx.stroke();
      }
    } else {
      this.update(now);
      this.draw();
    }

    requestAnimationFrame((t) => this.loop(t));
  }
}

window.Visualizer = Visualizer;
