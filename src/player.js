((app) => {
  'use strict';

  class Player {
    constructor(spawn) {
      const cfg = app.PLAYER_CONFIG;
      this.drawWidth = cfg.drawWidth;
      this.drawHeight = cfg.drawHeight;
      this.width = cfg.hitboxWidth;
      this.height = cfg.hitboxHeight;

      this.x = spawn.x - this.width / 2;
      this.y = spawn.bottomY - this.height;
      this.vx = 0;
      this.vy = 0;
      this.facing = 1; // 1: 右, -1: 左

      this.grounded = false;
      this.coyoteTimer = 0;
      this.jumpBufferTimer = 0;

      this.hp = cfg.maxHp;
      this.maxHp = cfg.maxHp;
      this.invincibleTimer = 0;
      this.hurtAnimTimer = 0;
      this.tookDamage = false;

      this.walkTimer = 0;
      this.walkIndex = 0;
    }

    get centerX() {
      return this.x + this.width / 2;
    }

    get bottom() {
      return this.y + this.height;
    }

    update(dt, input, stage, audio, effects) {
      const cfg = app.PLAYER_CONFIG;
      const keys = app.KEY_GROUPS;
      const prevBottom = this.bottom;

      if (this.invincibleTimer > 0) {
        this.invincibleTimer = Math.max(0, this.invincibleTimer - dt);
      }
      if (this.hurtAnimTimer > 0) {
        this.hurtAnimTimer = Math.max(0, this.hurtAnimTimer - dt);
      }

      // 水平移動入力
      const moveLeft = input.isDown(keys.LEFT);
      const moveRight = input.isDown(keys.RIGHT);
      const moveDir = (moveRight ? 1 : 0) - (moveLeft ? 1 : 0);

      if (moveDir !== 0) {
        this.facing = moveDir;
        const accel = this.grounded ? cfg.accelX : cfg.airAccelX;
        this.vx += moveDir * accel * dt;
        if (Math.abs(this.vx) > cfg.maxSpeedX) {
          this.vx = moveDir * cfg.maxSpeedX;
        }
      } else {
        const decel = this.grounded ? cfg.frictionX : cfg.airFrictionX;
        if (Math.abs(this.vx) <= decel * dt) {
          this.vx = 0;
        } else {
          this.vx -= Math.sign(this.vx) * decel * dt;
        }
      }

      // コヨーテタイム & ジャンプバッファ
      if (this.grounded) {
        this.coyoteTimer = cfg.coyoteTime;
      } else {
        this.coyoteTimer = Math.max(0, this.coyoteTimer - dt);
      }

      if (input.wasPressed(keys.JUMP)) {
        this.jumpBufferTimer = cfg.jumpBufferTime;
      } else {
        this.jumpBufferTimer = Math.max(0, this.jumpBufferTimer - dt);
      }

      if (this.jumpBufferTimer > 0 && this.coyoteTimer > 0) {
        this.vy = cfg.jumpVelocity;
        this.grounded = false;
        this.coyoteTimer = 0;
        this.jumpBufferTimer = 0;
        audio.playSe('seJump');
        effects.spawnDust(this.centerX, this.bottom, 5);
      }

      // 可変ジャンプ（上昇中にキーを離したら速度カット）
      if (input.wasReleased(keys.JUMP) && this.vy < 0) {
        this.vy *= cfg.jumpCutMultiplier;
      }

      // 重力適用
      this.vy = Math.min(cfg.maxFallSpeed, this.vy + cfg.gravity * dt);

      // 1. X軸移動 & 衝突解決
      this.x += this.vx * dt;
      this._resolveHorizontalCollisions(stage);

      // 2. Y軸移動 & 衝突解決
      const wasGrounded = this.grounded;
      this.y += this.vy * dt;
      this.grounded = false;
      this._resolveVerticalCollisions(stage, prevBottom, audio);

      if (!wasGrounded && this.grounded && this.vy === 0) {
        effects.spawnDust(this.centerX, this.bottom, 4);
      }

      // 歩行アニメーション更新
      if (this.grounded && Math.abs(this.vx) > 20) {
        this.walkTimer += dt;
        if (this.walkTimer >= cfg.walkFrameDuration) {
          this.walkTimer -= cfg.walkFrameDuration;
          this.walkIndex = (this.walkIndex + 1) % 4;
        }
      } else {
        this.walkTimer = 0;
        this.walkIndex = 0;
      }

      return prevBottom;
    }

    startCelebration() {
      this.invincibleTimer = 0;
      this.hurtAnimTimer = 0;
      this.vx = 0;
      this.facing = 1;
      if (this.grounded) {
        this.vy = -260;
        this.grounded = false;
      }
      this.walkTimer = 0;
      this.walkIndex = 0;
    }

    updateCelebration(dt, stage, audio, effects) {
      const cfg = app.PLAYER_CONFIG;
      const prevBottom = this.bottom;

      this.vy = Math.min(cfg.maxFallSpeed, this.vy + cfg.gravity * dt);
      const wasGrounded = this.grounded;
      this.y += this.vy * dt;
      this.grounded = false;
      this._resolveVerticalCollisions(stage, prevBottom, audio);

      if (!wasGrounded && this.grounded && this.vy === 0) {
        effects.spawnDust(this.centerX, this.bottom, 4);
      }
    }

    _resolveHorizontalCollisions(stage) {
      const tileSize = app.TILE_SIZE;

      if (this.x < 0) {
        this.x = 0;
        this.vx = 0;
      } else if (this.x + this.width > stage.width) {
        this.x = stage.width - this.width;
        this.vx = 0;
      }

      const topRow = Math.floor((this.y + 2) / tileSize);
      const bottomRow = Math.floor((this.y + this.height - 2) / tileSize);
      const leftCol = Math.floor(this.x / tileSize);
      const rightCol = Math.floor((this.x + this.width - 0.001) / tileSize);

      if (this.vx > 0) {
        for (let r = topRow; r <= bottomRow; r += 1) {
          if (stage.isSolid(rightCol, r)) {
            this.x = rightCol * tileSize - this.width;
            this.vx = 0;
            break;
          }
        }
      } else if (this.vx < 0) {
        for (let r = topRow; r <= bottomRow; r += 1) {
          if (stage.isSolid(leftCol, r)) {
            this.x = (leftCol + 1) * tileSize;
            this.vx = 0;
            break;
          }
        }
      }
    }

    _resolveVerticalCollisions(stage, prevBottom, audio) {
      const tileSize = app.TILE_SIZE;
      const leftCol = Math.floor((this.x + 2) / tileSize);
      const rightCol = Math.floor((this.x + this.width - 2) / tileSize);

      if (this.vy >= 0) {
        const bottomRow = Math.floor((this.y + this.height) / tileSize);
        for (let c = leftCol; c <= rightCol; c += 1) {
          const tile = stage.getTile(c, bottomRow);
          const tileTop = bottomRow * tileSize;
          if (tile === app.TILE_SOLID) {
            this.y = tileTop - this.height;
            this.vy = 0;
            this.grounded = true;
            return;
          }
          // 雲足場は上から乗る場合のみ着地（すり抜け床）
          if (tile === app.TILE_CLOUD && prevBottom <= tileTop + 6) {
            this.y = tileTop - this.height;
            this.vy = 0;
            this.grounded = true;
            return;
          }
        }
      } else {
        const topRow = Math.floor(this.y / tileSize);
        for (let c = leftCol; c <= rightCol; c += 1) {
          if (stage.isSolid(c, topRow)) {
            this.y = (topRow + 1) * tileSize;
            this.vy = 0;
            audio.playSe('seBump');
            return;
          }
        }
      }
    }

    bounceFromStomp(isHoldingJump) {
      const cfg = app.PLAYER_CONFIG;
      this.vy = isHoldingJump
        ? cfg.stompHighBounceVelocity
        : cfg.stompBounceVelocity;
      this.grounded = false;
      this.coyoteTimer = 0;
    }

    takeDamage(sourceX) {
      const cfg = app.PLAYER_CONFIG;
      if (this.invincibleTimer > 0) return false;
      this.hp = Math.max(0, this.hp - 1);
      this.tookDamage = true;
      this.invincibleTimer = cfg.invincibleDuration;
      this.hurtAnimTimer = 0.35;

      const knockDir = this.centerX < sourceX ? -1 : 1;
      this.vx = knockDir * cfg.knockbackVx;
      this.vy = cfg.knockbackVy;
      this.grounded = false;
      return true;
    }

    isFallenIntoPit() {
      return this.y > app.PLAYER_CONFIG.pitFallY;
    }

    _getSprite(images) {
      if (this.hurtAnimTimer > 0) return images.playerDamage;
      if (!this.grounded) return images.playerJump;
      if (Math.abs(this.vx) > 20) {
        const walkSprites = [
          images.playerWalkA,
          images.playerWalkB,
          images.playerWalkC,
          images.playerWalkD,
        ];
        return walkSprites[this.walkIndex];
      }
      return images.playerIdle;
    }

    draw(ctx, images, cameraX) {
      if (
        this.invincibleTimer > 0 &&
        Math.floor(this.invincibleTimer * 16) % 2 === 0
      ) {
        return;
      }

      const img = this._getSprite(images);
      if (!img) return;

      const screenCenterX = Math.round(this.x + this.width / 2 - cameraX);
      const bottomY = Math.round(this.y + this.height);

      ctx.save();
      ctx.translate(screenCenterX, bottomY);
      if (this.facing < 0) {
        ctx.scale(-1, 1);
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

  app.Player = Player;
})(window.BananaDash = window.BananaDash || {});
