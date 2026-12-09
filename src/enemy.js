((app) => {
  'use strict';

  class Enemy {
    constructor({ type, x, bottomY, dir = -1 }) {
      this.type = type;
      const cfg = app.ENEMY_CONFIG[type];
      this.drawWidth = cfg.drawWidth;
      this.drawHeight = cfg.drawHeight;
      this.width = cfg.hitboxWidth;
      this.height = cfg.hitboxHeight;
      this.scoreValue = cfg.score;

      this.x = x - this.width / 2;
      this.y = bottomY - this.height;
      this.dir = dir >= 0 ? 1 : -1;
      this.vx = 0;
      this.vy = 0;

      this.alive = true;
      this.squashed = false;
      this.squashTimer = 0;

      this.animTimer = Math.random() * 0.2;
      this.animFrame = 0;

      // ワーム用の移動/休止ステート
      this.phase = 'move';
      this.phaseTimer = type === 'worm' ? app.ENEMY_CONFIG.worm.moveDuration : 0;
    }

    get centerX() {
      return this.x + this.width / 2;
    }

    get bottom() {
      return this.y + this.height;
    }

    squash() {
      this.alive = false;
      this.squashed = true;
      this.squashTimer = 0.22;
    }

    update(dt, stage) {
      if (this.squashed) {
        this.squashTimer -= dt;
        return;
      }
      if (!this.alive) return;

      const cfg = app.ENEMY_CONFIG[this.type];
      let speed = cfg.speed;

      if (this.type === 'worm') {
        this.phaseTimer -= dt;
        if (this.phase === 'move') {
          if (this.phaseTimer <= 0) {
            this.phase = 'rest';
            this.phaseTimer = cfg.restDuration;
          }
        } else {
          speed = 0;
          if (this.phaseTimer <= 0) {
            this.phase = 'move';
            this.phaseTimer = cfg.moveDuration;
          }
        }
      }

      if (speed > 0) {
        const nextX = this.x + this.dir * speed * dt;
        if (this._shouldTurnAround(nextX, stage)) {
          this.dir *= -1;
        } else {
          this.x = nextX;
        }
      }

      // アニメーション更新
      this.animTimer += dt;
      if (this.animTimer >= cfg.animDuration) {
        this.animTimer -= cfg.animDuration;
        this.animFrame = (this.animFrame + 1) % 2;
      }
    }

    _shouldTurnAround(nextX, stage) {
      const tileSize = app.TILE_SIZE;

      if (nextX < 0 || nextX + this.width > stage.width) {
        return true;
      }

      // 前方の壁衝突チェック
      const frontX = this.dir > 0 ? nextX + this.width : nextX;
      const frontCol = Math.floor(frontX / tileSize);
      const topRow = Math.floor((this.y + 2) / tileSize);
      const bottomRow = Math.floor((this.y + this.height - 2) / tileSize);

      for (let r = topRow; r <= bottomRow; r += 1) {
        if (stage.isSolid(frontCol, r)) {
          return true;
        }
      }

      // 進行方向の足場端（崖）チェック：穴に落ちないよう折り返す
      const probeX = this.dir > 0 ? nextX + this.width + 2 : nextX - 2;
      const probeCol = Math.floor(probeX / tileSize);
      const belowRow = Math.floor((this.y + this.height + 4) / tileSize);
      if (!stage.isSupportive(probeCol, belowRow)) {
        return true;
      }

      return false;
    }

    isFinished() {
      return !this.alive && (!this.squashed || this.squashTimer <= 0);
    }

    _getSprite(images) {
      if (this.type === 'slime') {
        if (this.squashed) return images.slimeRest;
        return this.animFrame === 0 ? images.slimeWalkA : images.slimeWalkB;
      }
      // worm
      if (this.squashed || this.phase === 'rest') {
        return images.wormRest;
      }
      return this.animFrame === 0 ? images.wormMoveA : images.wormMoveB;
    }

    draw(ctx, images, cameraX) {
      if (this.isFinished()) return;

      const img = this._getSprite(images);
      if (!img) return;

      const screenCenterX = this.x + this.width / 2 - cameraX;
      if (screenCenterX < -80 || screenCenterX > ctx.canvas.width + 80) return;

      const bottomY = this.y + this.height;
      const scaleY = this.squashed ? 0.35 : 1;
      const scaleX = this.squashed ? 1.25 : 1;

      ctx.save();
      ctx.translate(Math.round(screenCenterX), Math.round(bottomY));
      // 元スプライトは左向きを基本としているため、右移動時に反転
      const facingScaleX = this.dir > 0 ? -1 : 1;
      ctx.scale(facingScaleX * scaleX, scaleY);
      if (this.squashed) {
        ctx.globalAlpha = Math.max(0, this.squashTimer / 0.22);
      }
      ctx.drawImage(
        img,
        -this.drawWidth / 2,
        -this.drawHeight,
        this.drawWidth,
        this.drawHeight
      );
      ctx.restore();
    }
  }

  app.Enemy = Enemy;
})(window.BananaDash = window.BananaDash || {});
