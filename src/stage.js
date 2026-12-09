((app) => {
  'use strict';

  const TILE_EMPTY = 0;
  const TILE_SOLID = 1;
  const TILE_CLOUD = 2;

  function createEmptyGrid() {
    return Array.from({ length: app.STAGE_ROWS }, () =>
      Array.from({ length: app.STAGE_COLS }, () => TILE_EMPTY)
    );
  }

  function fillRect(grid, colStart, colEnd, rowStart, rowEnd, type) {
    for (let r = rowStart; r <= rowEnd; r += 1) {
      if (r < 0 || r >= app.STAGE_ROWS) continue;
      for (let c = colStart; c <= colEnd; c += 1) {
        if (c < 0 || c >= app.STAGE_COLS) continue;
        grid[r][c] = type;
      }
    }
  }

  function buildStageLayout() {
    const grid = createEmptyGrid();

    // Zone 1 (0..18): 導入エリア
    fillRect(grid, 0, 18, 7, 8, TILE_SOLID);
    fillRect(grid, 8, 11, 6, 6, TILE_SOLID); // 1段高い練習足場

    // Zone 2 (19..45): 穴とスライム
    // Pit #1: 19..20 (2タイル)
    fillRect(grid, 21, 27, 7, 8, TILE_SOLID);
    // Pit #2: 28..29 (2タイル)
    fillRect(grid, 30, 34, 7, 8, TILE_SOLID);
    fillRect(grid, 31, 34, 5, 5, TILE_CLOUD); // 雲足場
    // Pit #3: 35..37 (3タイル)
    fillRect(grid, 38, 45, 7, 8, TILE_SOLID);

    // Zone 3 (46..78): ワームと連続足場
    fillRect(grid, 46, 54, 7, 8, TILE_SOLID);
    // Pit #4: 55..56 (2タイル)
    fillRect(grid, 57, 60, 6, 8, TILE_SOLID); // 1段高い島足場
    // Pit #5: 61..62 (2タイル)
    fillRect(grid, 63, 66, 7, 8, TILE_SOLID);
    // Pit #6: 67..69 (3タイル)
    fillRect(grid, 70, 78, 7, 8, TILE_SOLID);
    fillRect(grid, 72, 75, 5, 5, TILE_CLOUD);

    // Zone 4 (79..112): 複合チャレンジ
    // Pit #7: 79..80 (2タイル)
    fillRect(grid, 81, 89, 7, 8, TILE_SOLID);
    fillRect(grid, 80, 83, 5, 5, TILE_CLOUD);
    fillRect(grid, 85, 88, 4, 4, TILE_CLOUD);
    // Pit #8: 90..92 (3タイル)
    fillRect(grid, 90, 92, 5, 5, TILE_CLOUD); // 上段ルート用の雲橋
    fillRect(grid, 93, 103, 7, 8, TILE_SOLID);
    fillRect(grid, 96, 100, 5, 5, TILE_CLOUD);
    // Pit #9: 104..106 (3タイル)
    fillRect(grid, 107, 112, 6, 8, TILE_SOLID); // 1段高い足場

    // Zone 5 (113..129): ゴールエリア
    // Pit #10: 113..114 (2タイル)
    fillRect(grid, 115, 129, 7, 8, TILE_SOLID);

    return grid;
  }

  const ENEMY_SPAWNS = [
    // Zone 1
    { type: 'slime', col: 15, groundRow: 7, dir: -1 },
    // Zone 2
    { type: 'slime', col: 24, groundRow: 7, dir: -1 },
    { type: 'slime', col: 41, groundRow: 7, dir: -1 },
    // Zone 3
    { type: 'worm', col: 50, groundRow: 7, dir: -1 },
    { type: 'slime', col: 64, groundRow: 7, dir: 1 },
    { type: 'worm', col: 74, groundRow: 7, dir: -1 },
    // Zone 4
    { type: 'slime', col: 85, groundRow: 7, dir: -1 },
    { type: 'worm', col: 96, groundRow: 7, dir: 1 },
    { type: 'slime', col: 101, groundRow: 7, dir: -1 },
    { type: 'worm', col: 109, groundRow: 6, dir: -1 },
  ];

  class Stage {
    constructor() {
      this.cols = app.STAGE_COLS;
      this.rows = app.STAGE_ROWS;
      this.width = app.STAGE_WIDTH;
      this.height = app.STAGE_HEIGHT;
      this.tileSize = app.TILE_SIZE;
      this.grid = buildStageLayout();

      this.playerSpawn = {
        x: 2 * this.tileSize + this.tileSize / 2,
        bottomY: 7 * this.tileSize,
      };

      this.goal = {
        x: 125 * this.tileSize + 12,
        y: 7 * this.tileSize - 130,
        width: 44,
        height: 130,
        poleX: 125 * this.tileSize + 22,
        baseY: 7 * this.tileSize,
      };
    }

    getTile(col, row) {
      if (col < 0 || col >= this.cols) return TILE_EMPTY;
      if (row < 0) return TILE_EMPTY;
      if (row >= this.rows) return TILE_EMPTY;
      return this.grid[row][col];
    }

    isSolid(col, row) {
      return this.getTile(col, row) === TILE_SOLID;
    }

    isSupportive(col, row) {
      const t = this.getTile(col, row);
      return t === TILE_SOLID || t === TILE_CLOUD;
    }

    getEnemySpawns() {
      return ENEMY_SPAWNS.map((spawn) => ({
        type: spawn.type,
        x: spawn.col * this.tileSize + this.tileSize / 2,
        bottomY: spawn.groundRow * this.tileSize,
        dir: spawn.dir,
      }));
    }

    resolveTileImage(images, col, row, tileType) {
      if (tileType === TILE_SOLID) {
        const hasTop = this.isSolid(col, row - 1);
        const hasLeft = this.isSolid(col - 1, row);
        const hasRight = this.isSolid(col + 1, row);

        if (!hasTop) {
          if (!hasLeft && hasRight) return images.tileTopLeft;
          if (hasLeft && !hasRight) return images.tileTopRight;
          return images.tileTop;
        }
        if (!hasLeft && hasRight) return images.tileLeft;
        if (hasLeft && !hasRight) return images.tileRight;
        return images.tileCenter;
      }

      if (tileType === TILE_CLOUD) {
        const hasLeft = this.getTile(col - 1, row) === TILE_CLOUD;
        const hasRight = this.getTile(col + 1, row) === TILE_CLOUD;
        if (!hasLeft && hasRight) return images.cloudLeft;
        if (hasLeft && !hasRight) return images.cloudRight;
        return images.cloudMiddle;
      }

      return null;
    }

    drawBackground(ctx, images, cameraX) {
      const skyGrad = ctx.createLinearGradient(0, 0, 0, app.CANVAS_HEIGHT);
      skyGrad.addColorStop(0, '#72c8f8');
      skyGrad.addColorStop(0.65, '#bfe9ff');
      skyGrad.addColorStop(1, '#e6f7ff');
      ctx.fillStyle = skyGrad;
      ctx.fillRect(0, 0, app.CANVAS_WIDTH, app.CANVAS_HEIGHT);

      this._drawParallaxLayer(ctx, images.bgClouds, cameraX, 0.2, 0);
      this._drawParallaxLayer(ctx, images.bgHills, cameraX, 0.45, 0);
    }

    _drawParallaxLayer(ctx, img, cameraX, factor, offsetY) {
      if (!img) return;
      const scale = app.CANVAS_HEIGHT / img.height;
      const drawWidth = Math.round(img.width * scale);
      const drawHeight = app.CANVAS_HEIGHT;
      const scrollX = (cameraX * factor) % drawWidth;
      let startX = -scrollX;
      if (startX > 0) startX -= drawWidth;

      for (let x = startX; x < app.CANVAS_WIDTH; x += drawWidth) {
        ctx.drawImage(img, Math.round(x), offsetY, drawWidth + 1, drawHeight);
      }
    }

    drawTiles(ctx, images, cameraX) {
      const startCol = Math.max(0, Math.floor(cameraX / this.tileSize) - 1);
      const endCol = Math.min(
        this.cols - 1,
        Math.ceil((cameraX + app.CANVAS_WIDTH) / this.tileSize) + 1
      );

      for (let r = 0; r < this.rows; r += 1) {
        for (let c = startCol; c <= endCol; c += 1) {
          const tileType = this.grid[r][c];
          if (tileType === TILE_EMPTY) continue;
          const img = this.resolveTileImage(images, c, r, tileType);
          if (!img) continue;
          const drawX = Math.round(c * this.tileSize - cameraX);
          const drawY = r * this.tileSize;
          ctx.drawImage(img, drawX, drawY, this.tileSize, this.tileSize);
        }
      }

      this._drawGoalFlag(ctx, cameraX);
    }

    _drawGoalFlag(ctx, cameraX) {
      const screenX = Math.round(this.goal.poleX - cameraX);
      if (screenX < -80 || screenX > app.CANVAS_WIDTH + 80) return;

      const baseY = this.goal.baseY;
      const topY = this.goal.y;
      const wave = Math.sin(performance.now() * 0.006) * 4;

      // 台座
      ctx.fillStyle = '#475569';
      ctx.fillRect(screenX - 14, baseY - 12, 28, 12);
      ctx.fillStyle = '#64748b';
      ctx.fillRect(screenX - 10, baseY - 18, 20, 6);

      // ポール
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(screenX - 3, topY, 6, baseY - topY - 16);

      // 旗（なびくフラッグ）
      ctx.fillStyle = '#ff4d4f';
      ctx.beginPath();
      ctx.moveTo(screenX + 3, topY + 8);
      ctx.quadraticCurveTo(
        screenX + 26,
        topY + 14 + wave,
        screenX + 50,
        topY + 20 - wave * 0.5
      );
      ctx.lineTo(screenX + 44, topY + 34 - wave * 0.3);
      ctx.quadraticCurveTo(
        screenX + 24,
        topY + 40 + wave,
        screenX + 3,
        topY + 46
      );
      ctx.closePath();
      ctx.fill();

      // 旗の中の星風アクセント
      ctx.fillStyle = '#ffe066';
      ctx.beginPath();
      ctx.arc(screenX + 20, topY + 27 + wave * 0.4, 6, 0, Math.PI * 2);
      ctx.fill();

      // ポール先端の金玉
      ctx.fillStyle = '#ffca3a';
      ctx.beginPath();
      ctx.arc(screenX, topY, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#d97706';
      ctx.lineWidth = 2;
      ctx.stroke();

      // GOAL ラベル
      ctx.font = 'bold 13px "Segoe UI", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#1e293b';
      ctx.fillText('GOAL', screenX, topY - 14);
    }
  }

  app.TILE_EMPTY = TILE_EMPTY;
  app.TILE_SOLID = TILE_SOLID;
  app.TILE_CLOUD = TILE_CLOUD;
  app.Stage = Stage;
})(window.BananaDash = window.BananaDash || {});
