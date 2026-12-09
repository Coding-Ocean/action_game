((app) => {
  'use strict';

  class EffectsManager {
    constructor() {
      this.particles = [];
      this.floatingTexts = [];
      this.shakeTimer = 0;
      this.shakeDuration = 0;
      this.shakeMagnitude = 0;
    }

    clear() {
      this.particles.length = 0;
      this.floatingTexts.length = 0;
      this.shakeTimer = 0;
    }

    triggerShake(magnitude = 4, duration = 0.15) {
      this.shakeMagnitude = magnitude;
      this.shakeDuration = duration;
      this.shakeTimer = duration;
    }

    spawnStompBurst(x, y, color = '#ffe066') {
      const count = 10;
      for (let i = 0; i < count; i += 1) {
        const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.3;
        const speed = 70 + Math.random() * 110;
        this.particles.push({
          x,
          y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 40,
          radius: 3 + Math.random() * 3,
          color: i % 2 === 0 ? color : '#ffffff',
          life: 0.32 + Math.random() * 0.16,
          maxLife: 0.48,
          gravity: 360,
        });
      }
    }

    spawnDust(x, y, count = 5) {
      for (let i = 0; i < count; i += 1) {
        this.particles.push({
          x: x + (Math.random() - 0.5) * 16,
          y,
          vx: (Math.random() - 0.5) * 80,
          vy: -20 - Math.random() * 45,
          radius: 2.5 + Math.random() * 2.5,
          color: 'rgba(255, 255, 255, 0.85)',
          life: 0.25 + Math.random() * 0.12,
          maxLife: 0.37,
          gravity: 60,
        });
      }
    }

    spawnGoalConfetti(x, y) {
      const palette = ['#ff595e', '#ffca3a', '#8ac926', '#1982c4', '#ffffff'];
      for (let i = 0; i < 36; i += 1) {
        const angle = -Math.PI / 2 + (Math.random() - 0.5) * 2.1;
        const speed = 130 + Math.random() * 210;
        this.particles.push({
          x,
          y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          radius: 3.5 + Math.random() * 3,
          color: palette[i % palette.length],
          life: 0.9 + Math.random() * 0.6,
          maxLife: 1.5,
          gravity: 340,
        });
      }
    }

    spawnFloatingText(x, y, text, color = '#ffe066') {
      this.floatingTexts.push({
        x,
        y,
        vy: -55,
        text,
        color,
        life: 0.75,
        maxLife: 0.75,
      });
    }

    update(dt) {
      if (this.shakeTimer > 0) {
        this.shakeTimer = Math.max(0, this.shakeTimer - dt);
      }

      for (let i = this.particles.length - 1; i >= 0; i -= 1) {
        const p = this.particles[i];
        p.life -= dt;
        if (p.life <= 0) {
          this.particles.splice(i, 1);
          continue;
        }
        p.vy += p.gravity * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
      }

      for (let i = this.floatingTexts.length - 1; i >= 0; i -= 1) {
        const t = this.floatingTexts[i];
        t.life -= dt;
        if (t.life <= 0) {
          this.floatingTexts.splice(i, 1);
          continue;
        }
        t.y += t.vy * dt;
      }
    }

    getShakeOffset() {
      if (this.shakeTimer <= 0 || this.shakeDuration <= 0) {
        return { x: 0, y: 0 };
      }
      const ratio = this.shakeTimer / this.shakeDuration;
      const mag = this.shakeMagnitude * ratio;
      return {
        x: (Math.random() * 2 - 1) * mag,
        y: (Math.random() * 2 - 1) * mag,
      };
    }

    draw(ctx, cameraX) {
      for (const p of this.particles) {
        const alpha = Math.max(0, p.life / p.maxLife);
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x - cameraX, p.y, p.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      for (const t of this.floatingTexts) {
        const alpha = Math.max(0, t.life / t.maxLife);
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.font = 'bold 18px "Segoe UI", sans-serif';
        ctx.textAlign = 'center';
        ctx.lineWidth = 4;
        ctx.strokeStyle = 'rgba(16, 25, 35, 0.85)';
        ctx.strokeText(t.text, t.x - cameraX, t.y);
        ctx.fillStyle = t.color;
        ctx.fillText(t.text, t.x - cameraX, t.y);
        ctx.restore();
      }
    }
  }

  app.EffectsManager = EffectsManager;
})(window.BananaDash = window.BananaDash || {});
