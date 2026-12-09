((app) => {
  'use strict';

  function rectsOverlap(a, b) {
    return (
      a.x < b.x + b.width &&
      a.x + a.width > b.x &&
      a.y < b.y + b.height &&
      a.y + a.height > b.y
    );
  }

  class Game {
    constructor(canvas) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d');

      this.loader = new app.AssetLoader();
      this.audio = null;
      this.effects = new app.EffectsManager();
      this.stage = new app.Stage();
      this.input = new app.InputManager(canvas, () => this.audio?.unlock());

      this.state = app.GAME_STATES.LOADING;
      this.player = null;
      this.enemies = [];
      this.cameraX = 0;

      this.elapsedTime = 0;
      this.score = 0;
      this.defeatedCount = 0;
      this.noDamageBonus = 0;
      this.gameOverReason = '';
      this.hitstopTimer = 0;
      this.goalTimer = 0;

      this.lastTime = 0;
    }

    async init() {
      requestAnimationFrame((t) => this.loop(t));
      try {
        await this.loader.loadAll();
        this.audio = new app.AudioManager(this.loader.audios);
        this.enterTitle();
      } catch (err) {
        console.error(err);
      }
    }

    resetStageObjects() {
      this.player = new app.Player(this.stage.playerSpawn);
      this.enemies = this.stage
        .getEnemySpawns()
        .map((spawn) => new app.Enemy(spawn));
      this.effects.clear();
      this.cameraX = 0;
      this.elapsedTime = 0;
      this.score = 0;
      this.defeatedCount = 0;
      this.noDamageBonus = 0;
      this.gameOverReason = '';
      this.hitstopTimer = 0;
      this.goalTimer = 0;
    }

    enterTitle() {
      this.resetStageObjects();
      this.state = app.GAME_STATES.TITLE;
      this.audio.playBgm('bgmTitle', { loop: true, restart: true });
    }

    startGame() {
      this.resetStageObjects();
      this.state = app.GAME_STATES.PLAYING;
      this.audio.playSe('seSelect');
      this.audio.playBgm('bgmIngame', { loop: true, restart: true });
    }

    triggerClear() {
      this.state = app.GAME_STATES.GOAL_CELEBRATION;
      this.goalTimer = app.GOAL_CELEBRATION_DURATION;
      this.noDamageBonus = this.player.tookDamage ? 0 : 500;
      const timeBonus =
        this.elapsedTime <= app.PAR_TIME_SECONDS
          ? Math.round((app.PAR_TIME_SECONDS - this.elapsedTime) * 10)
          : 0;
      this.score += 500 + this.noDamageBonus + timeBonus;

      this.player.startCelebration();
      this.effects.spawnGoalConfetti(
        this.stage.goal.poleX,
        this.stage.goal.y + 30
      );
      this.effects.spawnFloatingText(
        this.stage.goal.poleX,
        this.stage.goal.y - 26,
        'GOAL!',
        '#ffca3a'
      );
      this.audio.playSe('seGem');
      this.audio.playBgm('bgmClear', { loop: false, restart: true });
    }

    triggerGameOver(reason) {
      this.state = app.GAME_STATES.GAMEOVER;
      this.gameOverReason = reason;
      this.audio.playBgm('bgmGameover', { loop: false, restart: true });
    }

    getProgressRatio() {
      if (!this.player) return 0;
      const startX = this.stage.playerSpawn.x;
      const goalX = this.stage.goal.poleX;
      return Math.max(
        0,
        Math.min(1, (this.player.centerX - startX) / (goalX - startX))
      );
    }

    handleGlobalActions(clicks) {
      if (this.input.wasPressed(app.KEY_GROUPS.MUTE)) {
        this.audio.toggleMute();
      }
      for (const pt of clicks) {
        if (app.hitTest(app.UI_RECTS.MUTE_BUTTON, pt)) {
          this.audio.toggleMute();
          return true;
        }
      }
      return false;
    }

    update(dt) {
      const states = app.GAME_STATES;
      const keys = app.KEY_GROUPS;
      const rects = app.UI_RECTS;

      if (this.state === states.LOADING) return;

      const clicks = this.input.consumeClicks();
      const muteClicked = this.handleGlobalActions(clicks);

      if (this.state === states.TITLE) {
        const startClicked = !muteClicked && clicks.length > 0;
        if (startClicked || this.input.wasPressed(keys.CONFIRM)) {
          this.startGame();
        }
        return;
      }

      if (this.state === states.PAUSED) {
        if (this.input.wasPressed(keys.PAUSE)) {
          this.state = states.PLAYING;
          this.audio.resumeBgm();
          return;
        }
        if (this.input.wasPressed(keys.RETRY)) {
          this.startGame();
          return;
        }
        if (this.input.wasPressed(keys.TITLE)) {
          this.enterTitle();
          return;
        }
        if (!muteClicked) {
          for (const pt of clicks) {
            if (app.hitTest(rects.PAUSE_RESUME, pt)) {
              this.state = states.PLAYING;
              this.audio.resumeBgm();
              return;
            }
            if (app.hitTest(rects.PAUSE_RETRY, pt)) {
              this.startGame();
              return;
            }
            if (app.hitTest(rects.PAUSE_TITLE, pt)) {
              this.enterTitle();
              return;
            }
          }
        }
        return;
      }

      if (this.state === states.GOAL_CELEBRATION) {
        this.goalTimer = Math.max(0, this.goalTimer - dt);
        this.player.updateCelebration(dt, this.stage, this.audio, this.effects);
        this.effects.update(dt);
        if (this.goalTimer <= 0 && this.effects.particles.length === 0) {
          this.state = states.GAMECLEAR;
        }
        return;
      }

      if (this.state === states.GAMECLEAR || this.state === states.GAMEOVER) {
        this.effects.update(dt);
        const retryClicked =
          !muteClicked && clicks.some((pt) => app.hitTest(rects.RESULT_RETRY, pt));
        const titleClicked =
          !muteClicked && clicks.some((pt) => app.hitTest(rects.RESULT_TITLE, pt));

        if (
          retryClicked ||
          this.input.wasPressed(keys.CONFIRM) ||
          this.input.wasPressed(keys.RETRY)
        ) {
          this.startGame();
          return;
        }
        if (titleClicked || this.input.wasPressed(keys.TITLE)) {
          this.enterTitle();
          return;
        }
        return;
      }

      // PLAYING ステート
      if (this.input.wasPressed(keys.PAUSE)) {
        this.state = states.PAUSED;
        this.audio.pauseBgm();
        return;
      }

      if (this.input.wasPressed(keys.RETRY)) {
        this.startGame();
        return;
      }

      this.elapsedTime += dt;
      this.effects.update(dt);

      if (this.hitstopTimer > 0) {
        this.hitstopTimer = Math.max(0, this.hitstopTimer - dt);
        return;
      }

      const prevBottom = this.player.update(
        dt,
        this.input,
        this.stage,
        this.audio,
        this.effects
      );

      for (const enemy of this.enemies) {
        enemy.update(dt, this.stage);
      }
      this.enemies = this.enemies.filter((e) => !e.isFinished());

      this._handleEnemyCollisions(prevBottom);

      if (this.player.hp <= 0) {
        this.triggerGameOver('敵にぶつかってHPがなくなった！');
        return;
      }

      if (this.player.isFallenIntoPit()) {
        this.audio.playSe('seHurt');
        this.triggerGameOver('穴に落ちてしまった！');
        return;
      }

      if (rectsOverlap(this.player, this.stage.goal)) {
        this.triggerClear();
        return;
      }

      const targetCameraX = this.player.x - app.CANVAS_WIDTH * 0.35;
      const maxCameraX = this.stage.width - app.CANVAS_WIDTH;
      this.cameraX = Math.max(0, Math.min(maxCameraX, targetCameraX));
    }

    _handleEnemyCollisions(prevBottom) {
      const holdingJump = this.input.isDown(app.KEY_GROUPS.JUMP);

      for (const enemy of this.enemies) {
        if (!enemy.alive) continue;
        if (!rectsOverlap(this.player, enemy)) continue;

        const isFalling = this.player.vy > 0;
        const isStompPosition = prevBottom <= enemy.y + enemy.height * 0.55;

        if (isFalling && isStompPosition) {
          enemy.squash();
          this.player.y = enemy.y - this.player.height;
          this.player.bounceFromStomp(holdingJump);
          this.defeatedCount += 1;
          this.score += enemy.scoreValue;

          this.audio.playSe('seDisappear');
          this.audio.playSe(holdingJump ? 'seJumpHigh' : 'seJump');
          this.effects.spawnStompBurst(
            enemy.centerX,
            enemy.y + 8,
            enemy.type === 'slime' ? '#7dd3fc' : '#fda4af'
          );
          this.effects.spawnFloatingText(
            enemy.centerX,
            enemy.y - 8,
            `+${enemy.scoreValue}`
          );
        } else {
          const damaged = this.player.takeDamage(enemy.centerX);
          if (damaged) {
            this.audio.playSe('seHurt');
            this.hitstopTimer = 0.05;
            this.effects.triggerShake(5, 0.16);
          }
        }
      }
    }

    render() {
      const ctx = this.ctx;
      const states = app.GAME_STATES;
      ctx.clearRect(0, 0, app.CANVAS_WIDTH, app.CANVAS_HEIGHT);

      if (this.state === states.LOADING) {
        app.ui.drawLoadingScreen(ctx, this.loader.progress);
        return;
      }

      const shake = this.effects.getShakeOffset();
      const renderCamX = this.cameraX + shake.x;

      ctx.save();
      ctx.translate(0, shake.y);

      this.stage.drawBackground(ctx, this.loader.images, renderCamX);
      this.stage.drawTiles(ctx, this.loader.images, renderCamX);

      for (const enemy of this.enemies) {
        enemy.draw(ctx, this.loader.images, renderCamX);
      }

      this.player.draw(ctx, this.loader.images, renderCamX);
      this.effects.draw(ctx, renderCamX);

      ctx.restore();

      const muted = this.audio ? this.audio.muted : false;

      if (this.state === states.TITLE) {
        app.ui.drawTitleScreen(ctx, this.loader.images, muted);
        return;
      }

      app.ui.drawHud(ctx, {
        hp: this.player.hp,
        maxHp: this.player.maxHp,
        elapsedTime: this.elapsedTime,
        score: this.score,
        progressRatio:
          this.state === states.GOAL_CELEBRATION ||
          this.state === states.GAMECLEAR
            ? 1
            : this.getProgressRatio(),
        muted,
      });

      if (this.state === states.PAUSED) {
        app.ui.drawPauseOverlay(ctx, muted);
      } else if (this.state === states.GAMECLEAR) {
        app.ui.drawResultOverlay(ctx, {
          isClear: true,
          elapsedTime: this.elapsedTime,
          score: this.score,
          defeatedCount: this.defeatedCount,
          noDamageBonus: this.noDamageBonus,
          progressRatio: 1,
          muted,
        });
      } else if (this.state === states.GAMEOVER) {
        app.ui.drawResultOverlay(ctx, {
          isClear: false,
          elapsedTime: this.elapsedTime,
          score: this.score,
          defeatedCount: this.defeatedCount,
          noDamageBonus: 0,
          progressRatio: this.getProgressRatio(),
          reason: this.gameOverReason,
          muted,
        });
      }
    }

    loop(timestamp) {
      if (!this.lastTime) this.lastTime = timestamp;
      const rawDt = (timestamp - this.lastTime) / 1000;
      this.lastTime = timestamp;
      const dt = Math.min(Math.max(rawDt, 0), app.MAX_DT);

      this.update(dt);
      this.render();
      this.input.endFrame();

      requestAnimationFrame((t) => this.loop(t));
    }
  }

  const canvas = document.getElementById('gameCanvas');
  const game = new Game(canvas);
  game.init();
})(window.BananaDash = window.BananaDash || {});
