((app) => {
  'use strict';

  class AudioManager {
    constructor(audioAssets) {
      this.assets = audioAssets;
      this.muted = false;
      this.unlocked = false;
      this.currentBgm = null;
      this.currentBgmKey = null;
      this.currentBgmLoop = true;
      this.bgmVolume = 0.45;
      this.seVolume = 0.6;
    }

    unlock() {
      if (this.unlocked) return;
      this.unlocked = true;
      if (this.currentBgm && this.currentBgm.paused && !this.muted) {
        this.currentBgm.play().catch(() => {});
      }
    }

    playBgm(key, { loop = true, restart = false } = {}) {
      const entry = this.assets[key];
      if (!entry) return;

      if (this.currentBgmKey === key && !restart && this.currentBgm) {
        this.currentBgm.loop = loop;
        if (!this.muted && this.currentBgm.paused) {
          this.currentBgm.play().catch(() => {});
        }
        return;
      }

      this.stopBgm();

      const bgm = new Audio(entry.src);
      bgm.loop = loop;
      bgm.volume = this.muted ? 0 : this.bgmVolume;
      this.currentBgm = bgm;
      this.currentBgmKey = key;
      this.currentBgmLoop = loop;

      if (!this.muted) {
        bgm.play().catch(() => {
          // 自動再生制限中は unlock() 時に再生を再試行する
        });
      }
    }

    pauseBgm() {
      if (this.currentBgm && !this.currentBgm.paused) {
        this.currentBgm.pause();
      }
    }

    resumeBgm() {
      if (this.currentBgm && !this.muted && this.currentBgm.paused) {
        this.currentBgm.play().catch(() => {});
      }
    }

    stopBgm() {
      if (this.currentBgm) {
        this.currentBgm.pause();
        this.currentBgm.currentTime = 0;
        this.currentBgm = null;
        this.currentBgmKey = null;
      }
    }

    playSe(key) {
      if (this.muted) return;
      const entry = this.assets[key];
      if (!entry) return;

      const se = entry.template.cloneNode();
      se.volume = this.seVolume;
      se.play().catch(() => {});
    }

    toggleMute() {
      this.muted = !this.muted;
      if (this.currentBgm) {
        this.currentBgm.volume = this.muted ? 0 : this.bgmVolume;
        if (this.muted) {
          this.currentBgm.pause();
        } else {
          this.currentBgm.play().catch(() => {});
        }
      }
      return this.muted;
    }
  }

  app.AudioManager = AudioManager;
})(window.BananaDash = window.BananaDash || {});
