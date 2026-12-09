((app) => {
  'use strict';

  function loadImage(src) {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => reject(new Error(`画像の読み込みに失敗しました: ${src}`));
      img.src = src;
    });
  }

  function loadAudio(src) {
    return new Promise((resolve) => {
      const audio = new Audio();
      let settled = false;
      const finish = () => {
        if (settled) return;
        settled = true;
        audio.removeEventListener('canplaythrough', finish);
        audio.removeEventListener('loadeddata', finish);
        audio.removeEventListener('loadedmetadata', finish);
        audio.removeEventListener('suspend', finish);
        audio.removeEventListener('error', finish);
        resolve(audio);
      };
      audio.preload = 'auto';
      audio.addEventListener('canplaythrough', finish, { once: true });
      audio.addEventListener('loadeddata', finish, { once: true });
      audio.addEventListener('loadedmetadata', finish, { once: true });
      audio.addEventListener('suspend', finish, { once: true });
      audio.addEventListener('error', finish, { once: true });
      audio.src = src;
      audio.load();
      // モバイル環境ではユーザー操作まで音声読込が保留されるため短めのタイムアウトを設定
      setTimeout(finish, 500);
    });
  }

  class AssetLoader {
    constructor() {
      this.images = {};
      this.audios = {};
      this.loadedCount = 0;
      this.totalCount =
        Object.keys(app.IMAGE_ASSETS).length +
        Object.keys(app.AUDIO_ASSETS).length;
    }

    get progress() {
      if (this.totalCount === 0) return 1;
      return this.loadedCount / this.totalCount;
    }

    async loadAll() {
      const imagePromises = Object.entries(app.IMAGE_ASSETS).map(
        async ([key, src]) => {
          const img = await loadImage(src);
          this.images[key] = img;
          this.loadedCount += 1;
        }
      );

      const audioPromises = Object.entries(app.AUDIO_ASSETS).map(
        async ([key, src]) => {
          const audio = await loadAudio(src);
          this.audios[key] = { src, template: audio };
          this.loadedCount += 1;
        }
      );

      await Promise.all([...imagePromises, ...audioPromises]);
    }
  }

  app.AssetLoader = AssetLoader;
})(window.BananaDash = window.BananaDash || {});
