((app) => {
  'use strict';

  app.CANVAS_WIDTH = 800;
  app.CANVAS_HEIGHT = 450;

  app.TILE_SIZE = 50;
  app.STAGE_COLS = 130;
  app.STAGE_ROWS = 9;
  app.STAGE_WIDTH = app.STAGE_COLS * app.TILE_SIZE; // 6500 px
  app.STAGE_HEIGHT = app.STAGE_ROWS * app.TILE_SIZE; // 450 px

  app.GAME_STATES = {
    LOADING: 'LOADING',
    TITLE: 'TITLE',
    PLAYING: 'PLAYING',
    PAUSED: 'PAUSED',
    GOAL_CELEBRATION: 'GOAL_CELEBRATION',
    GAMECLEAR: 'GAMECLEAR',
    GAMEOVER: 'GAMEOVER',
  };

  app.PAR_TIME_SECONDS = 60.0;
  app.GOAL_CELEBRATION_DURATION = 1.8;
  app.MAX_DT = 0.05;

  app.PLAYER_CONFIG = {
    drawWidth: 48,
    drawHeight: 64,
    hitboxWidth: 28,
    hitboxHeight: 54,
    maxSpeedX: 250,
    accelX: 2200,
    frictionX: 2400,
    airAccelX: 1650,
    airFrictionX: 600,
    gravity: 1500,
    maxFallSpeed: 750,
    jumpVelocity: -595,
    jumpCutMultiplier: 0.45,
    coyoteTime: 0.1,
    jumpBufferTime: 0.1,
    stompBounceVelocity: -420,
    stompHighBounceVelocity: -580,
    maxHp: 3,
    invincibleDuration: 1.2,
    knockbackVx: 200,
    knockbackVy: -310,
    pitFallY: app.CANVAS_HEIGHT + 32,
    walkFrameDuration: 0.1,
  };

  app.ENEMY_CONFIG = {
    slime: {
      drawWidth: 44,
      drawHeight: 44,
      hitboxWidth: 34,
      hitboxHeight: 30,
      speed: 80,
      animDuration: 0.22,
      score: 100,
    },
    worm: {
      drawWidth: 46,
      drawHeight: 46,
      hitboxWidth: 36,
      hitboxHeight: 26,
      speed: 135,
      moveDuration: 0.8,
      restDuration: 0.5,
      animDuration: 0.16,
      score: 150,
    },
  };

  app.IMAGE_ASSETS = {
    bgClouds: 'assets/images/backgrounds/background_clouds.png',
    bgHills: 'assets/images/backgrounds/background_color_hills.png',

    playerIdle: 'assets/images/player/banana_idle.png',
    playerWalkA: 'assets/images/player/banana_walk_a.png',
    playerWalkB: 'assets/images/player/banana_walk_b.png',
    playerWalkC: 'assets/images/player/banana_walk_c.png',
    playerWalkD: 'assets/images/player/banana_walk_d.png',
    playerJump: 'assets/images/player/banana_jump.png',
    playerDamage: 'assets/images/player/banana_damage.png',

    slimeRest: 'assets/images/enemies/slime_normal_rest.png',
    slimeWalkA: 'assets/images/enemies/slime_normal_walk_a.png',
    slimeWalkB: 'assets/images/enemies/slime_normal_walk_b.png',

    wormRest: 'assets/images/enemies/worm_normal_rest.png',
    wormMoveA: 'assets/images/enemies/worm_normal_move_a.png',
    wormMoveB: 'assets/images/enemies/worm_normal_move_b.png',

    tileCenter: 'assets/images/tiles/terrain_grass_block_center.png',
    tileLeft: 'assets/images/tiles/terrain_grass_block_left.png',
    tileRight: 'assets/images/tiles/terrain_grass_block_right.png',
    tileTop: 'assets/images/tiles/terrain_grass_block_top.png',
    tileTopLeft: 'assets/images/tiles/terrain_grass_block_top_left.png',
    tileTopRight: 'assets/images/tiles/terrain_grass_block_top_right.png',

    cloudLeft: 'assets/images/tiles/terrain_grass_cloud_left.png',
    cloudMiddle: 'assets/images/tiles/terrain_grass_cloud_middle.png',
    cloudRight: 'assets/images/tiles/terrain_grass_cloud_right.png',
  };

  app.AUDIO_ASSETS = {
    bgmTitle: 'assets/audios/gamestart/plucked_sparrow.mp3',
    bgmIngame: 'assets/audios/ingame/sunny_sprites.mp3',
    bgmClear: 'assets/audios/gameclear/level_cleared.mp3',
    bgmGameover: 'assets/audios/gameover/game_over.mp3',

    seJump: 'assets/audios/se/sfx_jump.ogg',
    seJumpHigh: 'assets/audios/se/sfx_jump-high.ogg',
    seDisappear: 'assets/audios/se/sfx_disappear.ogg',
    seHurt: 'assets/audios/se/sfx_hurt.ogg',
    seBump: 'assets/audios/se/sfx_bump.ogg',
    seSelect: 'assets/audios/se/sfx_select.ogg',
    seGem: 'assets/audios/se/sfx_gem.ogg',
  };
})(window.BananaDash = window.BananaDash || {});
