((app) => {
  'use strict';

  const UNLOCK_EVENTS = [
    'touchstart',
    'touchend',
    'pointerdown',
    'click',
    'keydown',
  ];

  class AudioManager {
    constructor(audioAssets) {
      this.assets = audioAssets;
      this.muted = false;
      this.pausedByUser = false;
      this.currentBgm = null;
      this.currentBgmKey = null;
      this.currentBgmLoop = true;
      this.bgmVolume = 0.45;
      this.seVolume = 0.6;

      this._onGesture = () => this.unlock();
      for (const evt of UNLOCK_EVENTS) {
        window.addEventListener(evt, this._onGesture, {
          capture: true,
          passive: true,
        });
      }
    }

    unlock() {
      // 再生中であるべき BGM が自動再生制限で止まっていれば即座に再開する
      if (
        this.currentBgm &&
        !this.muted &&
        !this.pausedByUser &&
        this.currentBgm.paused
      ) {
        this.currentBgm.muted = false;
        this.currentBgm.volume = this.bgmVolume;
        const p = this.currentBgm.play();
        if (p && typeof p.then === 'function') {
          p.then(() => {
            const activeEntry = this.assets[this.currentBgmKey];
            if (activeEntry) activeEntry.unlocked = true;
          }).catch(() => {});
        }
      }

      // モバイル向けに未解放の Audio 要素も同一ジェスチャー内でサイレント解放しておく
      for (const [key, entry] of Object.entries(this.assets)) {
        if (
          !entry ||
          !entry.template ||
          entry.unlocked ||
          entry.unlocking ||
          key === this.currentBgmKey
        ) {
          continue;
        }
        const el = entry.template;
        entry.unlocking = true;
        el._shouldPauseAfterUnlock = true;
        el.muted = true;

        const finishUnlock = () => {
          entry.unlocked = true;
          entry.unlocking = false;
          if (el._shouldPauseAfterUnlock && this.currentBgmKey !== key) {
            el.pause();
            try {
              el.currentTime = 0;
            } catch (_) {
              // 未読込状態での currentTime リセット失敗は無視
            }
          }
          el.muted = this.muted;
        };

        try {
          const p = el.play();
          if (p && typeof p.then === 'function') {
            p.then(finishUnlock).catch(() => {
              entry.unlocking = false;
              el.muted = this.muted;
            });
          } else {
            finishUnlock();
          }
        } catch (_) {
          entry.unlocking = false;
          el.muted = this.muted;
        }
      }
    }

    playBgm(key, { loop = true, restart = false } = {}) {
      const entry = this.assets[key];
      if (!entry) return;

      this.pausedByUser = false;

      if (this.currentBgmKey === key && !restart && this.currentBgm) {
        this.currentBgm.loop = loop;
        this.currentBgm.muted = this.muted;
        this.currentBgm.volume = this.muted ? 0 : this.bgmVolume;
        if (!this.muted && this.currentBgm.paused) {
          this.currentBgm.play().catch(() => {});
        }
        return;
      }

      this.stopBgm();
      this.pausedByUser = false;

      const bgm = entry.template || new Audio(entry.src);
      bgm._shouldPauseAfterUnlock = false;
      bgm.loop = loop;
      bgm.muted = this.muted;
      bgm.volume = this.muted ? 0 : this.bgmVolume;
      try {
        bgm.currentTime = 0;
      } catch (_) {
        // 未読込時のリセット失敗は無視
      }

      this.currentBgm = bgm;
      this.currentBgmKey = key;
      this.currentBgmLoop = loop;

      if (!this.muted) {
        const p = bgm.play();
        if (p && typeof p.then === 'function') {
          p.then(() => {
            entry.unlocked = true;
          }).catch(() => {
            // 自動再生制限中は unlock() 時に再生を再試行する
          });
        }
      }
    }

    pauseBgm() {
      this.pausedByUser = true;
      if (this.currentBgm && !this.currentBgm.paused) {
        this.currentBgm.pause();
      }
    }

    resumeBgm() {
      this.pausedByUser = false;
      if (this.currentBgm && !this.muted && this.currentBgm.paused) {
        this.currentBgm.muted = false;
        this.currentBgm.volume = this.bgmVolume;
        this.currentBgm.play().catch(() => {});
      }
    }

    stopBgm() {
      this.pausedByUser = false;
      if (this.currentBgm) {
        this.currentBgm._shouldPauseAfterUnlock = false;
        this.currentBgm.pause();
        try {
          this.currentBgm.currentTime = 0;
        } catch (_) {
          // 未読込時のリセット失敗は無視
        }
        this.currentBgm = null;
        this.currentBgmKey = null;
      }
    }

    playSe(key) {
      if (this.muted) return;
      const entry = this.assets[key];
      if (!entry || !entry.template) return;

      const tpl = entry.template;
      tpl._shouldPauseAfterUnlock = false;

      const playTemplate = () => {
        tpl.muted = false;
        tpl.volume = this.seVolume;
        try {
          tpl.currentTime = 0;
        } catch (_) {
          // 未読込時のリセット失敗は無視
        }
        tpl.play().catch(() => {});
      };

      if (tpl.paused || tpl.ended) {
        playTemplate();
        return;
      }

      const se = tpl.cloneNode();
      se.muted = false;
      se.volume = this.seVolume;
      const p = se.play();
      if (p && typeof p.catch === 'function') {
        p.catch(() => playTemplate());
      }
    }

    toggleMute() {
      this.muted = !this.muted;
      if (this.currentBgm) {
        this.currentBgm.muted = this.muted;
        this.currentBgm.volume = this.muted ? 0 : this.bgmVolume;
        if (this.muted) {
          this.currentBgm.pause();
        } else if (!this.pausedByUser) {
          this.currentBgm.play().catch(() => {});
        }
      }
      return this.muted;
    }
  }

  app.AudioManager = AudioManager;
})(window.BananaDash = window.BananaDash || {});
