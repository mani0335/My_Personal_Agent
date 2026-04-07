/* ==========================================
   ARIA – Avatar Renderer (avatar.js)
   Draws a human-like animated face on canvas
   ========================================== */

class ARIAAvatar {
  constructor(canvasId) {
    this.canvas = document.getElementById(canvasId);
    this.ctx = this.canvas.getContext('2d');
    this.W = this.canvas.width;   // uses whatever size is set in HTML
    this.H = this.canvas.height;
    this.frame = 0;
    this.state = 'idle'; // 'idle' | 'listening' | 'speaking' | 'thinking'
    this.blinkTimer = 0;
    this.blinkInterval = Math.random() * 150 + 80;
    this.mouthOpen = 0;
    this.mouthTarget = 0;
    this.eyeOffsetX = 0;
    this.eyeOffsetY = 0;
    this.headBob = 0;
    this.accent = [0, 245, 255]; // RGB
    this.mouthPhase = 0;
    this.breathPhase = 0;
    this.particles = [];
    this.running = false;
    this._raf = null;
  }

  setAccent(r, g, b) {
    this.accent = [r, g, b];
  }

  setState(state) {
    this.state = state;
  }

  start() {
    this.running = true;
    this._loop();
  }

  stop() {
    this.running = false;
    if (this._raf) cancelAnimationFrame(this._raf);
  }

  _loop() {
    if (!this.running) return;
    this._update();
    this._draw();
    this._raf = requestAnimationFrame(() => this._loop());
  }

  _update() {
    this.frame++;
    this.breathPhase += 0.03;

    // Blink
    this.blinkTimer++;
    if (this.blinkTimer > this.blinkInterval) {
      this.blinkTimer = 0;
      this.blinkInterval = Math.random() * 180 + 60;
    }

    // Mouth animation for speaking
    if (this.state === 'speaking') {
      this.mouthPhase += 0.25;
      this.mouthTarget = (Math.sin(this.mouthPhase) * 0.5 + 0.5) * 0.7 + 0.05;
      this.headBob = Math.sin(this.mouthPhase * 0.3) * 2;
    } else if (this.state === 'listening') {
      this.mouthTarget = 0.08 + Math.sin(this.frame * 0.1) * 0.04;
      this.headBob = 0;
    } else if (this.state === 'thinking') {
      this.mouthTarget = 0.05;
      this.eyeOffsetX = Math.sin(this.frame * 0.03) * 3;
      this.eyeOffsetY = -2;
    } else {
      this.mouthTarget = 0.04 + Math.sin(this.breathPhase) * 0.02;
      this.headBob = Math.sin(this.breathPhase * 0.5) * 1;
      if (this.state !== 'thinking') this.eyeOffsetX *= 0.9;
      this.eyeOffsetY *= 0.9;
    }

    // Smooth mouth
    this.mouthOpen += (this.mouthTarget - this.mouthOpen) * 0.2;

    // Subtle eye movement (idle)
    if (this.state === 'idle') {
      if (this.frame % 200 === 0) {
        this.eyeOffsetX = (Math.random() - 0.5) * 4;
        this.eyeOffsetY = (Math.random() - 0.5) * 2;
      }
      this.eyeOffsetX += (0 - this.eyeOffsetX) * 0.02;
      this.eyeOffsetY += (0 - this.eyeOffsetY) * 0.02;
    }

    // Speaking particles
    if (this.state === 'speaking' && Math.random() < 0.3) {
      this.particles.push({
        x: this.W * 0.5 + (Math.random() - 0.5) * 30,
        y: this.H * 0.72 + this.headBob,
        vx: (Math.random() - 0.5) * 1.5,
        vy: -(Math.random() * 2 + 0.5),
        alpha: 0.7,
        r: Math.random() * 3 + 1
      });
    }

    // Update particles
    this.particles = this.particles.filter(p => {
      p.x += p.vx;
      p.y += p.vy;
      p.alpha -= 0.025;
      return p.alpha > 0;
    });
  }

  _draw() {
    const ctx = this.ctx;
    const W = this.W;
    const H = this.H;
    const cx = W / 2;
    const cy = H / 2 + this.headBob;
    const [ar, ag, ab] = this.accent;
    const acStr = `rgb(${ar},${ag},${ab})`;
    const acAlpha = (a) => `rgba(${ar},${ag},${ab},${a})`;

    ctx.clearRect(0, 0, W, H);

    // === Background gradient ===
    const bgGrad = ctx.createRadialGradient(cx, cy, 10, cx, cy, 90);
    bgGrad.addColorStop(0, `rgba(${ar*0.1|0},${ag*0.1|0},${ab*0.12|0},0.8)`);
    bgGrad.addColorStop(1, 'rgba(4,8,18,0.95)');
    ctx.fillStyle = bgGrad;
    ctx.beginPath();
    ctx.arc(cx, cy, 88, 0, Math.PI * 2);
    ctx.fill();

    // === Subtle inner circuit lines (background detail) ===
    this._drawCircuitBg(ctx, cx, cy, acAlpha);

    // === Neck ===
    const neckGrad = ctx.createLinearGradient(cx - 12, cy + 50, cx + 12, cy + 70);
    neckGrad.addColorStop(0, '#c8a080');
    neckGrad.addColorStop(1, '#a07860');
    ctx.fillStyle = neckGrad;
    ctx.beginPath();
    ctx.roundRect(cx - 13, cy + 48, 26, 24, [0, 0, 8, 8]);
    ctx.fill();

    // === Shoulders (shirt/collar) ===
    ctx.fillStyle = `rgba(${ar*0.2|0},${ag*0.2|0},${ab*0.25|0},0.9)`;
    ctx.beginPath();
    ctx.ellipse(cx, cy + 88, 52, 22, 0, 0, Math.PI * 2);
    ctx.fill();
    // Collar highlight
    ctx.strokeStyle = acAlpha(0.4);
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(cx - 15, cy + 68);
    ctx.bezierCurveTo(cx - 20, cy + 80, cx - 35, cy + 85, cx - 52, cy + 88);
    ctx.moveTo(cx + 15, cy + 68);
    ctx.bezierCurveTo(cx + 20, cy + 80, cx + 35, cy + 85, cx + 52, cy + 88);
    ctx.stroke();

    // === Head (face base) ===
    const faceGrad = ctx.createRadialGradient(cx - 5, cy - 5, 5, cx, cy, 55);
    faceGrad.addColorStop(0, '#f0c8a0');
    faceGrad.addColorStop(0.7, '#d4a070');
    faceGrad.addColorStop(1, '#b07850');
    ctx.fillStyle = faceGrad;
    ctx.beginPath();
    ctx.ellipse(cx, cy - 5, 50, 58, 0, 0, Math.PI * 2);
    ctx.fill();

    // Face edge shading
    const faceEdge = ctx.createRadialGradient(cx, cy - 5, 38, cx, cy - 5, 58);
    faceEdge.addColorStop(0, 'transparent');
    faceEdge.addColorStop(1, 'rgba(60,30,0,0.3)');
    ctx.fillStyle = faceEdge;
    ctx.beginPath();
    ctx.ellipse(cx, cy - 5, 50, 58, 0, 0, Math.PI * 2);
    ctx.fill();

    // === Hair ===
    this._drawHair(ctx, cx, cy, acStr, acAlpha);

    // === Eyebrows & Eyes ===
    this._drawEyes(ctx, cx, cy, acStr, acAlpha);

    // === Nose ===
    this._drawNose(ctx, cx, cy);

    // === Mouth ===
    this._drawMouth(ctx, cx, cy, acStr, acAlpha);

    // === Ears ===
    this._drawEars(ctx, cx, cy);

    // === Tech overlay (holographic HUD ring) ===
    this._drawHUDRing(ctx, cx, cy, acStr, acAlpha);

    // === Particles ===
    for (const p of this.particles) {
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fillStyle = acAlpha(p.alpha);
      ctx.fill();
    }

    // === State indicator glow ===
    if (this.state === 'listening') {
      ctx.save();
      ctx.globalAlpha = 0.15 + Math.sin(this.frame * 0.08) * 0.1;
      const pulseGrad = ctx.createRadialGradient(cx, cy, 30, cx, cy, 90);
      pulseGrad.addColorStop(0, acStr);
      pulseGrad.addColorStop(1, 'transparent');
      ctx.fillStyle = pulseGrad;
      ctx.beginPath();
      ctx.arc(cx, cy, 90, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  _drawCircuitBg(ctx, cx, cy, acAlpha) {
    ctx.save();
    ctx.globalAlpha = 0.08;
    ctx.strokeStyle = acAlpha(1);
    ctx.lineWidth = 0.5;
    // Small circuit nodes
    const nodes = [
      [cx - 60, cy - 20], [cx + 60, cy - 20],
      [cx - 70, cy + 20], [cx + 70, cy + 20],
    ];
    for (const [nx, ny] of nodes) {
      ctx.beginPath();
      ctx.arc(nx, ny, 3, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(nx, ny);
      ctx.lineTo(cx, ny);
      ctx.stroke();
    }
    ctx.restore();
  }

  _drawHair(ctx, cx, cy, acStr, acAlpha) {
    // Hair shadow / volume
    const hairGrad = ctx.createLinearGradient(cx - 50, cy - 65, cx + 50, cy);
    hairGrad.addColorStop(0, '#1a0a00');
    hairGrad.addColorStop(0.5, '#2d1500');
    hairGrad.addColorStop(1, '#1a0a00');

    ctx.fillStyle = hairGrad;
    // Hair top
    ctx.beginPath();
    ctx.ellipse(cx, cy - 50, 52, 32, 0, Math.PI, 0);
    ctx.fill();
    // Side hair left
    ctx.beginPath();
    ctx.ellipse(cx - 45, cy - 18, 10, 28, -0.2, 0, Math.PI * 2);
    ctx.fill();
    // Side hair right
    ctx.beginPath();
    ctx.ellipse(cx + 45, cy - 18, 10, 28, 0.2, 0, Math.PI * 2);
    ctx.fill();

    // Hair highlight
    ctx.save();
    ctx.globalAlpha = 0.15;
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.ellipse(cx - 10, cy - 58, 20, 8, -0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  _drawEars(ctx, cx, cy) {
    const earGrad1 = ctx.createRadialGradient(cx - 51, cy - 5, 1, cx - 51, cy - 5, 10);
    earGrad1.addColorStop(0, '#d4a070');
    earGrad1.addColorStop(1, '#a07050');
    ctx.fillStyle = earGrad1;
    ctx.beginPath();
    ctx.ellipse(cx - 51, cy - 5, 8, 12, 0, 0, Math.PI * 2);
    ctx.fill();

    const earGrad2 = ctx.createRadialGradient(cx + 51, cy - 5, 1, cx + 51, cy - 5, 10);
    earGrad2.addColorStop(0, '#d4a070');
    earGrad2.addColorStop(1, '#a07050');
    ctx.fillStyle = earGrad2;
    ctx.beginPath();
    ctx.ellipse(cx + 51, cy - 5, 8, 12, 0, 0, Math.PI * 2);
    ctx.fill();

    // Inner ear
    ctx.strokeStyle = 'rgba(100,60,20,0.4)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(cx - 51, cy - 4, 4, 0.3, Math.PI - 0.3);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx + 51, cy - 4, 4, 0.3, Math.PI - 0.3);
    ctx.stroke();
  }

  _drawEyes(ctx, cx, cy, acStr, acAlpha) {
    const ex = this.eyeOffsetX;
    const ey = this.eyeOffsetY;
    const blinkScale = this.blinkTimer > this.blinkInterval - 6
      ? Math.max(0, (this.blinkInterval - this.blinkTimer) / 6)
      : 1;

    // Eyebrows
    ctx.save();
    ctx.strokeStyle = '#2d1500';
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';

    // Left eyebrow
    ctx.beginPath();
    if (this.state === 'thinking') {
      ctx.moveTo(cx - 28, cy - 35);
      ctx.quadraticCurveTo(cx - 18, cy - 40, cx - 10, cy - 36);
    } else {
      ctx.moveTo(cx - 28, cy - 34);
      ctx.quadraticCurveTo(cx - 18, cy - 38, cx - 8, cy - 34);
    }
    ctx.stroke();

    // Right eyebrow
    ctx.beginPath();
    if (this.state === 'thinking') {
      ctx.moveTo(cx + 10, cy - 36);
      ctx.quadraticCurveTo(cx + 18, cy - 42, cx + 28, cy - 38);
    } else {
      ctx.moveTo(cx + 8, cy - 34);
      ctx.quadraticCurveTo(cx + 18, cy - 38, cx + 28, cy - 34);
    }
    ctx.stroke();
    ctx.restore();

    // Draw each eye
    for (const side of [-1, 1]) {
      const eyeCx = cx + side * 18 + ex;
      const eyeCy = cy - 14 + ey;
      const eyeW = 14;
      const eyeH = 10 * blinkScale;

      // Eye white (sclera)
      ctx.save();
      ctx.shadowColor = acAlpha(0.3);
      ctx.shadowBlur = 6;
      const eyeBg = ctx.createRadialGradient(eyeCx, eyeCy, 1, eyeCx, eyeCy, eyeW);
      eyeBg.addColorStop(0, '#ffffff');
      eyeBg.addColorStop(1, '#ddeeff');
      ctx.fillStyle = eyeBg;
      ctx.beginPath();
      ctx.ellipse(eyeCx, eyeCy, eyeW, eyeH, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      if (blinkScale > 0.1) {
        // Iris
        const irisCx = eyeCx + ex * 0.3;
        const irisCy = eyeCy + ey * 0.3;
        const irisGrad = ctx.createRadialGradient(irisCx - 2, irisCy - 2, 1, irisCx, irisCy, 7);
        irisGrad.addColorStop(0, acStr);
        irisGrad.addColorStop(0.5, acAlpha(0.7));
        irisGrad.addColorStop(1, 'rgba(0,10,30,0.9)');
        ctx.fillStyle = irisGrad;
        ctx.beginPath();
        ctx.ellipse(irisCx, irisCy, 7, 7 * blinkScale, 0, 0, Math.PI * 2);
        ctx.fill();

        // Pupil
        ctx.fillStyle = '#000';
        ctx.beginPath();
        ctx.ellipse(irisCx, irisCy, 3.5, 3.5 * blinkScale, 0, 0, Math.PI * 2);
        ctx.fill();

        // Eye shine
        ctx.fillStyle = 'rgba(255,255,255,0.8)';
        ctx.beginPath();
        ctx.ellipse(irisCx - 2, irisCy - 2, 2, 1.5 * blinkScale, -0.5, 0, Math.PI * 2);
        ctx.fill();
        // Second small shine
        ctx.fillStyle = 'rgba(255,255,255,0.4)';
        ctx.beginPath();
        ctx.arc(irisCx + 2, irisCy + 1, 1, 0, Math.PI * 2);
        ctx.fill();
      }

      // Eye outline
      ctx.strokeStyle = 'rgba(60,30,0,0.5)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.ellipse(eyeCx, eyeCy, eyeW, eyeH, 0, 0, Math.PI * 2);
      ctx.stroke();

      // Eyelids close on blink
      if (blinkScale < 0.5) {
        ctx.fillStyle = '#d4a070';
        ctx.beginPath();
        ctx.ellipse(eyeCx, eyeCy, eyeW + 1, eyeH + 2, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  _drawNose(ctx, cx, cy) {
    ctx.strokeStyle = 'rgba(100,60,20,0.35)';
    ctx.lineWidth = 1.8;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(cx - 3, cy - 5);
    ctx.lineTo(cx - 3, cy + 9);
    ctx.bezierCurveTo(cx - 3, cy + 14, cx - 9, cy + 14, cx - 10, cy + 12);
    ctx.moveTo(cx + 3, cy - 5);
    ctx.lineTo(cx + 3, cy + 9);
    ctx.bezierCurveTo(cx + 3, cy + 14, cx + 9, cy + 14, cx + 10, cy + 12);
    ctx.stroke();
  }

  _drawMouth(ctx, cx, cy, acStr, acAlpha) {
    const openAmt = this.mouthOpen;
    const mouthY = cy + 28;
    const mouthW = 22;

    // Lips
    ctx.save();

    // Upper lip
    const lipColor = '#b05060';
    ctx.fillStyle = lipColor;
    ctx.beginPath();
    ctx.moveTo(cx - mouthW, mouthY);
    ctx.bezierCurveTo(cx - mouthW + 5, mouthY - 4, cx - 5, mouthY - 4, cx, mouthY - openAmt * 12);
    ctx.bezierCurveTo(cx + 5, mouthY - 4, cx + mouthW - 5, mouthY - 4, cx + mouthW, mouthY);
    ctx.closePath();
    ctx.fill();

    // Lower lip
    ctx.fillStyle = '#c06070';
    ctx.beginPath();
    ctx.moveTo(cx - mouthW, mouthY);
    ctx.bezierCurveTo(cx - 8, mouthY + 2 + openAmt * 14, cx + 8, mouthY + 2 + openAmt * 14, cx + mouthW, mouthY);
    ctx.closePath();
    ctx.fill();

    // Inside mouth (if open)
    if (openAmt > 0.08) {
      ctx.save();
      ctx.globalAlpha = Math.min(1, openAmt * 3);
      ctx.fillStyle = '#1a0005';
      ctx.beginPath();
      ctx.ellipse(cx, mouthY + openAmt * 3, mouthW * 0.75, openAmt * 10, 0, 0, Math.PI);
      ctx.fill();

      // Teeth (upper)
      ctx.fillStyle = '#f0f0f0';
      ctx.beginPath();
      ctx.ellipse(cx, mouthY - openAmt * 2, mouthW * 0.65, openAmt * 6, 0, Math.PI, 0);
      ctx.fill();
      ctx.restore();
    }

    // Lip highlight
    ctx.fillStyle = 'rgba(255,200,200,0.25)';
    ctx.beginPath();
    ctx.ellipse(cx, mouthY - 1, 12, 3, 0, 0, Math.PI * 2);
    ctx.fill();

    // Smile accents (dimples)
    ctx.strokeStyle = 'rgba(100,40,30,0.3)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(cx - mouthW, mouthY, 2, 0, Math.PI * 2);
    ctx.arc(cx + mouthW, mouthY, 2, 0, Math.PI * 2);
    ctx.stroke();

    ctx.restore();

    // Voice wave on speaking
    if (this.state === 'speaking') {
      ctx.save();
      ctx.globalAlpha = 0.5;
      ctx.strokeStyle = acStr;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      for (let i = -20; i <= 20; i++) {
        const waveY = mouthY + 20 + Math.sin(i * 0.4 + this.mouthPhase) * openAmt * 8;
        if (i === -20) ctx.moveTo(cx + i, waveY);
        else ctx.lineTo(cx + i, waveY);
      }
      ctx.stroke();
      ctx.restore();
    }
  }

  _drawHUDRing(ctx, cx, cy, acStr, acAlpha) {
    const time = this.frame * 0.02;
    ctx.save();
    ctx.globalAlpha = 0.4;

    // Outer arc ring
    const segments = 12;
    for (let i = 0; i < segments; i++) {
      const startAngle = (i / segments) * Math.PI * 2 + time;
      const endAngle = startAngle + (Math.PI * 2 / segments) * 0.6;
      ctx.beginPath();
      ctx.arc(cx, cy - 4, 86, startAngle, endAngle);
      ctx.strokeStyle = i % 3 === 0 ? acStr : acAlpha(0.4);
      ctx.lineWidth = i % 3 === 0 ? 2 : 1;
      ctx.stroke();
    }

    // Rotating dot
    const dotAngle = time * 2;
    ctx.beginPath();
    ctx.arc(cx + Math.cos(dotAngle) * 86, cy - 4 + Math.sin(dotAngle) * 86, 3, 0, Math.PI * 2);
    ctx.fillStyle = acStr;
    ctx.shadowColor = acStr;
    ctx.shadowBlur = 8;
    ctx.fill();

    ctx.restore();
  }
}

// Background particle network
class ParticleNetwork {
  constructor(canvasId) {
    this.canvas = document.getElementById(canvasId);
    this.ctx = this.canvas.getContext('2d');
    this.particles = [];
    this.mouse = { x: 0, y: 0 };
    this.accent = [0, 245, 255];
    this._resize();
    this._initParticles();
    window.addEventListener('resize', () => this._resize());
    window.addEventListener('mousemove', e => { this.mouse.x = e.clientX; this.mouse.y = e.clientY; });
  }

  setAccent(r, g, b) { this.accent = [r, g, b]; }

  _resize() {
    this.canvas.width = window.innerWidth;
    this.canvas.height = window.innerHeight;
  }

  _initParticles() {
    this.particles = [];
    const count = 60;
    for (let i = 0; i < count; i++) {
      this.particles.push({
        x: Math.random() * window.innerWidth,
        y: Math.random() * window.innerHeight,
        vx: (Math.random() - 0.5) * 0.4,
        vy: (Math.random() - 0.5) * 0.4,
        r: Math.random() * 2 + 0.5,
        alpha: Math.random() * 0.5 + 0.1
      });
    }
  }

  draw() {
    const ctx = this.ctx;
    const W = this.canvas.width;
    const H = this.canvas.height;
    const [ar, ag, ab] = this.accent;

    ctx.clearRect(0, 0, W, H);

    // Dark background
    const bgGrad = ctx.createLinearGradient(0, 0, W, H);
    bgGrad.addColorStop(0, '#020609');
    bgGrad.addColorStop(0.5, '#04080f');
    bgGrad.addColorStop(1, '#030710');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, W, H);

    for (const p of this.particles) {
      p.x += p.vx;
      p.y += p.vy;
      if (p.x < 0) p.x = W;
      if (p.x > W) p.x = 0;
      if (p.y < 0) p.y = H;
      if (p.y > H) p.y = 0;
    }

    // Lines between close particles
    for (let i = 0; i < this.particles.length; i++) {
      for (let j = i + 1; j < this.particles.length; j++) {
        const a = this.particles[i];
        const b = this.particles[j];
        const dx = a.x - b.x, dy = a.y - b.y;
        const dist = Math.sqrt(dx * dx + dy * dy);
        if (dist < 120) {
          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(b.x, b.y);
          ctx.strokeStyle = `rgba(${ar},${ag},${ab},${(1 - dist / 120) * 0.15})`;
          ctx.lineWidth = 0.5;
          ctx.stroke();
        }
      }
    }

    // Dots
    for (const p of this.particles) {
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(${ar},${ag},${ab},${p.alpha})`;
      ctx.fill();
    }

    requestAnimationFrame(() => this.draw());
  }
}

// Instantiate background
const bgNet = new ParticleNetwork('bg-canvas');
bgNet.draw();
