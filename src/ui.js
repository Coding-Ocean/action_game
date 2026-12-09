((app) => {
  'use strict';

  const W = app.CANVAS_WIDTH;
  const H = app.CANVAS_HEIGHT;

  const UI_RECTS = {
    MUTE_BUTTON: { x: W - 48, y: 12, width: 34, height: 34 },
    TITLE_START: { x: W / 2 - 120, y: 318, width: 240, height: 48 },
    RESULT_RETRY: { x: W / 2 - 135, y: 318, width: 125, height: 44 },
    RESULT_TITLE: { x: W / 2 + 10, y: 318, width: 125, height: 44 },
    PAUSE_RESUME: { x: W / 2 - 110, y: 215, width: 220, height: 42 },
    PAUSE_RETRY: { x: W / 2 - 110, y: 268, width: 220, height: 42 },
    PAUSE_TITLE: { x: W / 2 - 110, y: 321, width: 220, height: 42 },
  };

  function hitTest(rect, point) {
    return (
      point.x >= rect.x &&
      point.x <= rect.x + rect.width &&
      point.y >= rect.y &&
      point.y <= rect.y + rect.height
    );
  }

  function drawRoundedRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, r);
  }

  function drawHeart(ctx, cx, cy, size, filled) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.beginPath();
    ctx.moveTo(0, size * 0.35);
    ctx.bezierCurveTo(
      -size * 0.9,
      -size * 0.25,
      -size * 0.5,
      -size * 0.9,
      0,
      -size * 0.35
    );
    ctx.bezierCurveTo(
      size * 0.5,
      -size * 0.9,
      size * 0.9,
      -size * 0.25,
      0,
      size * 0.35
    );
    ctx.closePath();
    ctx.fillStyle = filled ? '#ff4d5a' : 'rgba(255, 255, 255, 0.22)';
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = filled ? '#fff5f5' : 'rgba(255, 255, 255, 0.45)';
    ctx.stroke();
    ctx.restore();
  }

  function drawButton(ctx, rect, label, fill = '#f59e0b', textColor = '#111827') {
    ctx.save();
    drawRoundedRect(ctx, rect.x, rect.y, rect.width, rect.height, 10);
    ctx.fillStyle = fill;
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.5)';
    ctx.stroke();

    ctx.fillStyle = textColor;
    ctx.font = 'bold 17px "Segoe UI", "Hiragino Kaku Gothic ProN", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, rect.x + rect.width / 2, rect.y + rect.height / 2 + 1);
    ctx.restore();
  }

  function drawMuteButton(ctx, muted) {
    const r = UI_RECTS.MUTE_BUTTON;
    ctx.save();
    drawRoundedRect(ctx, r.x, r.y, r.width, r.height, 8);
    ctx.fillStyle = 'rgba(15, 23, 42, 0.65)';
    ctx.fill();
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.3)';
    ctx.stroke();

    const cx = r.x + r.width / 2;
    const cy = r.y + r.height / 2;
    ctx.fillStyle = muted ? '#94a3b8' : '#ffe066';
    ctx.font = 'bold 13px "Segoe UI", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(muted ? 'MUTE' : 'SE', cx, cy + 1);
    ctx.restore();
  }

  function drawLoadingScreen(ctx, progress) {
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 0, W, H);

    ctx.fillStyle = '#ffe066';
    ctx.font = 'bold 28px "Segoe UI", "Hiragino Kaku Gothic ProN", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('BANANA DASH', W / 2, H / 2 - 42);

    const barW = 320;
    const barH = 18;
    const barX = (W - barW) / 2;
    const barY = H / 2;

    drawRoundedRect(ctx, barX, barY, barW, barH, 9);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.14)';
    ctx.fill();

    const fillW = Math.max(12, Math.round(barW * progress));
    drawRoundedRect(ctx, barX, barY, fillW, barH, 9);
    ctx.fillStyle = '#ffca3a';
    ctx.fill();

    ctx.fillStyle = '#cbd5e1';
    ctx.font = '14px "Segoe UI", sans-serif';
    ctx.fillText(
      `LOADING... ${Math.round(progress * 100)}%`,
      W / 2,
      barY + 42
    );
  }

  function drawTitleScreen(ctx, images, muted) {
    ctx.save();
    ctx.fillStyle = 'rgba(15, 23, 42, 0.38)';
    ctx.fillRect(0, 0, W, H);

    drawRoundedRect(ctx, W / 2 - 260, 44, 520, 360, 18);
    ctx.fillStyle = 'rgba(15, 23, 42, 0.8)';
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = 'rgba(255, 224, 102, 0.55)';
    ctx.stroke();

    if (images.playerIdle) {
      ctx.drawImage(images.playerIdle, W / 2 - 224, 72, 60, 80);
    }
    if (images.slimeWalkA) {
      ctx.drawImage(images.slimeWalkA, W / 2 + 124, 106, 42, 42);
    }
    if (images.wormMoveA) {
      ctx.drawImage(images.wormMoveA, W / 2 + 174, 106, 42, 42);
    }

    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffe066';
    ctx.font = 'bold 40px "Segoe UI", sans-serif';
    ctx.fillText('BANANA DASH', W / 2 - 10, 122);

    ctx.fillStyle = '#e2e8f0';
    ctx.font = '16px "Segoe UI", "Hiragino Kaku Gothic ProN", sans-serif';
    ctx.fillText('2種の敵を踏み越え、穴を避けてゴールを目指せ！', W / 2, 180);

    drawRoundedRect(ctx, W / 2 - 220, 204, 440, 92, 10);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
    ctx.fill();

    ctx.fillStyle = '#f8fafc';
    ctx.font = '14px "Segoe UI", "Hiragino Kaku Gothic ProN", sans-serif';
    ctx.fillText('移動: ← → / A D　　ジャンプ: Space / ↑ / W', W / 2, 232);
    ctx.fillStyle = '#cbd5e1';
    ctx.fillText('上から踏むと敵を倒してバウンド！（長押しで大ジャンプ）', W / 2, 258);
    ctx.fillText('目標クリアタイム: 60秒以内', W / 2, 282);

    drawButton(ctx, UI_RECTS.TITLE_START, 'GAME START', '#ffca3a', '#111827');

    ctx.fillStyle = '#cbd5e1';
    ctx.font = '13px "Segoe UI", "Hiragino Kaku Gothic ProN", sans-serif';
    ctx.fillText('クリック または SPACE / ENTER でスタート', W / 2, 386);

    drawMuteButton(ctx, muted);
    ctx.restore();
  }

  function drawHud(
    ctx,
    { hp, maxHp, elapsedTime, score, progressRatio, muted }
  ) {
    ctx.save();

    // 左上: HP ハート
    drawRoundedRect(ctx, 14, 12, 118, 34, 8);
    ctx.fillStyle = 'rgba(15, 23, 42, 0.65)';
    ctx.fill();
    for (let i = 0; i < maxHp; i += 1) {
      drawHeart(ctx, 36 + i * 36, 31, 14, i < hp);
    }

    // 中央上: 進行度バー
    const barX = 250;
    const barY = 18;
    const barW = 240;
    drawRoundedRect(ctx, barX - 10, 12, barW + 20, 34, 8);
    ctx.fillStyle = 'rgba(15, 23, 42, 0.65)';
    ctx.fill();

    drawRoundedRect(ctx, barX, barY + 4, barW, 8, 4);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.2)';
    ctx.fill();

    const clamped = Math.max(0, Math.min(1, progressRatio));
    drawRoundedRect(ctx, barX, barY + 4, Math.max(8, barW * clamped), 8, 4);
    ctx.fillStyle = '#ffca3a';
    ctx.fill();

    const markerX = barX + barW * clamped;
    ctx.fillStyle = '#ffe066';
    ctx.beginPath();
    ctx.arc(markerX, barY + 8, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ff4d4f';
    ctx.fillRect(barX + barW - 3, barY - 2, 4, 14);

    // 右上: TIME / SCORE
    drawRoundedRect(ctx, 514, 12, 228, 34, 8);
    ctx.fillStyle = 'rgba(15, 23, 42, 0.65)';
    ctx.fill();

    ctx.fillStyle = '#f8fafc';
    ctx.font = 'bold 14px "Consolas", "Segoe UI", monospace';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(`TIME ${elapsedTime.toFixed(2)}s`, 526, 30);
    ctx.fillStyle = '#ffe066';
    ctx.textAlign = 'right';
    ctx.fillText(`SCORE ${String(score).padStart(4, '0')}`, 730, 30);

    drawMuteButton(ctx, muted);
    ctx.restore();
  }

  function drawPauseOverlay(ctx, muted) {
    ctx.save();
    ctx.fillStyle = 'rgba(15, 23, 42, 0.62)';
    ctx.fillRect(0, 0, W, H);

    drawRoundedRect(ctx, W / 2 - 170, 125, 340, 260, 16);
    ctx.fillStyle = 'rgba(15, 23, 42, 0.9)';
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.25)';
    ctx.stroke();

    ctx.fillStyle = '#ffe066';
    ctx.font = 'bold 30px "Segoe UI", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('PAUSED', W / 2, 178);

    drawButton(
      ctx,
      UI_RECTS.PAUSE_RESUME,
      'ゲームに戻る (P / Esc)',
      '#ffca3a',
      '#111827'
    );
    drawButton(ctx, UI_RECTS.PAUSE_RETRY, 'やり直す (R)', '#38bdf8', '#0f172a');
    drawButton(
      ctx,
      UI_RECTS.PAUSE_TITLE,
      'タイトルへ戻る (T)',
      '#475569',
      '#f8fafc'
    );

    drawMuteButton(ctx, muted);
    ctx.restore();
  }

  function drawResultOverlay(
    ctx,
    {
      isClear,
      elapsedTime,
      score,
      defeatedCount,
      noDamageBonus,
      progressRatio,
      reason,
      muted,
    }
  ) {
    ctx.save();
    ctx.fillStyle = 'rgba(15, 23, 42, 0.62)';
    ctx.fillRect(0, 0, W, H);

    drawRoundedRect(ctx, W / 2 - 220, 68, 440, 316, 18);
    ctx.fillStyle = 'rgba(15, 23, 42, 0.92)';
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = isClear
      ? 'rgba(255, 202, 58, 0.75)'
      : 'rgba(255, 89, 94, 0.75)';
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.fillStyle = isClear ? '#ffca3a' : '#ff595e';
    ctx.font = 'bold 34px "Segoe UI", sans-serif';
    ctx.fillText(isClear ? 'STAGE CLEAR!' : 'GAME OVER', W / 2, 120);

    ctx.font = '15px "Segoe UI", "Hiragino Kaku Gothic ProN", sans-serif';
    if (isClear) {
      const parAchieved = elapsedTime <= app.PAR_TIME_SECONDS;
      ctx.fillStyle = parAchieved ? '#8ac926' : '#cbd5e1';
      ctx.fillText(
        parAchieved ? '目標タイム 60秒以内 達成！' : 'ゴール到達おめでとう！',
        W / 2,
        152
      );

      ctx.fillStyle = '#f8fafc';
      ctx.font = '16px "Segoe UI", "Hiragino Kaku Gothic ProN", sans-serif';
      ctx.fillText(`クリアタイム: ${elapsedTime.toFixed(2)} 秒`, W / 2, 192);
      ctx.fillText(`踏んだ敵の数: ${defeatedCount} 体`, W / 2, 222);
      ctx.fillText(
        `ノーダメージボーナス: ${noDamageBonus > 0 ? `+${noDamageBonus}` : '0'}`,
        W / 2,
        252
      );
      ctx.fillStyle = '#ffe066';
      ctx.font = 'bold 20px "Segoe UI", sans-serif';
      ctx.fillText(`TOTAL SCORE: ${score}`, W / 2, 290);
    } else {
      ctx.fillStyle = '#cbd5e1';
      ctx.fillText(reason || 'もう一度チャレンジしよう！', W / 2, 162);

      ctx.fillStyle = '#f8fafc';
      ctx.font = '18px "Segoe UI", "Hiragino Kaku Gothic ProN", sans-serif';
      ctx.fillText(
        `到達距離: ${Math.round(progressRatio * 100)}%`,
        W / 2,
        214
      );
      ctx.fillStyle = '#ffe066';
      ctx.font = '16px "Segoe UI", sans-serif';
      ctx.fillText(`SCORE: ${score}`, W / 2, 252);
    }

    drawButton(ctx, UI_RECTS.RESULT_RETRY, 'リトライ (R)', '#ffca3a', '#111827');
    drawButton(ctx, UI_RECTS.RESULT_TITLE, 'タイトル (T)', '#475569', '#f8fafc');

    drawMuteButton(ctx, muted);
    ctx.restore();
  }

  app.UI_RECTS = UI_RECTS;
  app.hitTest = hitTest;
  app.ui = {
    drawLoadingScreen,
    drawTitleScreen,
    drawHud,
    drawPauseOverlay,
    drawResultOverlay,
  };
})(window.BananaDash = window.BananaDash || {});
