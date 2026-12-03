/* game.js: state machine, gameplay rules (hearts, coins, checkpoints, respawn) and the G.game API. */
window.G = window.G || {};
(function (G) {
  'use strict';

  var T = 16;

  function sfx(name) { if (G.audio) G.audio.play(name); }

  var game = {
    // title | playing | paused | respawn (after a pit fall) | dead (0 hearts, death card) | complete
    state: 'title',
    stateTime: 0,       // frames spent in the current state
    frame: 0,           // fixed updates since load
    world: null,
    player: null,
    camera: null,
    entities: [],       // enemies, coins, checkpoint, goal
    platforms: [],      // moving platforms (updated before the player)
    effects: [],        // particles / popups (visual only)
    checkpoint: null,   // {tx, ty} of the active checkpoint; null = level start
    hearts: 3,
    coins: 0,
    time: 0,            // frames of play (HUD timer)
    deaths: 0,          // hearts lost in this run (stats / tests)
    freeze: 0,          // hit-stop frames left
    shakeTime: 0,       // screen shake frames left
    shakeMag: 0,        // screen shake amplitude (px)
    coinTotal: 0,       // coins available in the level (coins + bonus blocks)
    levelData: null,    // override for G.LEVEL_DATA (tests: useLevel)
    debug: false,
    manual: false,      // true = real-time loop does not call update(); tests drive step(n)
    fps: 0,
    ctx: null,

    init: function (ctx) {
      this.ctx = ctx;
      G.gfx.build(G.SPRITE_DATA);
      this.resetRun();
      this.setState('title');
    },

    loadLevel: function () {
      this.world = new G.World(this.levelData || G.LEVEL_DATA);
      this.player = new G.Player(this.world);
      this.camera = new G.Camera(this.world);
      var spawned = G.spawnEntities(this.world);
      this.entities = spawned.entities;
      this.platforms = spawned.platforms;
      this.coinTotal = this.entities.filter(function (e) { return e.type === 'coin'; }).length;
      for (var y = 0; y < this.world.rows; y++) {
        for (var x = 0; x < this.world.cols; x++) if (this.world.tiles[y][x] === 'bonus_block') this.coinTotal++;
      }
      this.effects = [];
      this.checkpoint = null;
      this.camera.snap(this.player);
    },

    // Full reset: level (blocks, enemies, coins), hearts, coin count, timer, checkpoint.
    resetRun: function () {
      this.loadLevel();
      this.hearts = G.CONFIG.health.maxHearts;
      this.coins = 0;
      this.time = 0;
      this.deaths = 0;
      this.freeze = 0;
      this.shakeTime = 0;
    },

    setState: function (s) { this.state = s; this.stateTime = 0; },

    start: function () {
      if (this.state !== 'title') return;
      this.resetRun();
      this.setState('playing');
    },

    restart: function () {
      this.resetRun();
      this.setState('playing');
    },

    // Test hook: play a different level (e.g. a fixture) from a fresh run.
    useLevel: function (data) {
      this.levelData = data || null;
      this.restart();
    },

    // ---- Gameplay rules ----
    hurtPlayer: function (source) {
      var p = this.player, h = G.CONFIG.health;
      if (this.state !== 'playing' || p.invuln > 0) return false;
      this.hearts--;
      this.deaths++;
      sfx('hurt');
      G.fx.hurt(this, p.centerX(), p.centerY());
      if (this.hearts <= 0) { this.gameOver(); return true; }
      var sx = source ? source.x + (source.w || 0) / 2 : p.centerX();
      var dir = G.util.sign(p.centerX() - sx) || -p.facing;
      p.vx = dir * h.knockbackX;
      p.vy = h.knockbackY;
      p.onGround = false;
      p.jumping = false;
      p.riding = null;
      p.invuln = h.invulnFrames;
      p.hurtTimer = h.knockbackLockFrames;
      this.freeze = h.hitFreezeFrames;
      this.addShake(3, 12);
      return true;
    },

    stompBounce: function (enemy) {
      var p = this.player;
      p.y = Math.min(p.y, enemy.y - p.h);
      p.vy = G.CONFIG.player.stompBounce;
      p.stompFrame = this.frame;
      p.jumping = false; // fixed bounce height (no jump-cut)
      p.onGround = false;
      sfx('stomp');
      G.fx.stomp(this, enemy.x + enemy.w / 2, enemy.y);
      G.fx.dust(this, enemy.x + enemy.w / 2, enemy.y + enemy.h);
      this.addShake(2, 8);
    },

    collectCoin: function (coin) {
      coin.remove = true;
      this.coins++;
      sfx('coin');
      G.fx.sparkle(this, coin.x + coin.w / 2, coin.y + coin.h / 2);
      G.fx.popup(this, '+1', coin.x + coin.w / 2, coin.y - 4);
    },

    activateCheckpoint: function (cp) {
      cp.activated = true;
      this.checkpoint = { tx: cp.tx, ty: cp.ty };
      this.hearts = G.CONFIG.health.maxHearts; // once: a checkpoint activates only once
      sfx('checkpoint');
    },

    reachGoal: function (goal) {
      if (this.state !== 'playing') return;
      this.player.vx = 0;
      this.goal = goal || null;
      sfx('goal');
      this.setState('complete');
    },

    // Goal celebration: Pip stops (physics only, no control), sparkles burst at the flag, then the overlay.
    updateComplete: function (input) {
      var p = this.player;
      p.invuln = 0;
      if (this.goal) this.goal.update(this);
      p.update(input, this.world, true);
      this.resolvePlatforms(p);
      this.camera.update(p);
      var g = this.goal;
      if (g && this.stateTime < G.CONFIG.game.celebrateFrames && this.stateTime % 12 === 0) {
        var k = this.stateTime / 12;
        G.fx.sparkle(this, g.x + g.w / 2 + Math.sin(k * 2.4) * 14, g.y + 8 + Math.cos(k * 1.7) * 12);
      }
      if (this.stateTime >= G.CONFIG.game.celebrateFrames && input.pressed('start')) this.restart();
    },

    addShake: function (mag, frames) {
      if (mag >= this.shakeMag || this.shakeTime <= 0) { this.shakeMag = mag; this.shakeTime = frames; }
    },

    // Current shake offset (only during play / celebration; never on UI screens).
    shakeOffset: function () {
      if (this.shakeTime <= 0 || (this.state !== 'playing' && this.state !== 'complete')) return { x: 0, y: 0 };
      var m = this.shakeMag * (this.shakeTime / 12 + 0.3);
      return { x: Math.round(Math.sin(this.frame * 2.7) * m), y: Math.round(Math.cos(this.frame * 3.3) * m) };
    },

    fallIntoPit: function () {
      this.hearts--;
      this.deaths++;
      sfx('pit');
      if (this.hearts <= 0) this.gameOver();
      else this.setState('respawn');
    },

    gameOver: function () {
      this.hearts = 0;
      this.setState('dead');
    },

    respawn: function () {
      var at = this.checkpoint || this.world.playerStart;
      var p = this.player;
      p.spawnAt(at.tx, at.ty); // facing right
      p.invuln = G.CONFIG.health.invulnFrames;
      this.camera.snap(p);
      this.setState('playing');
    },

    // Head bump: react to the bumped tile nearest Pip's center.
    handleCeiling: function (p) {
      var tiles = p.ceilingTiles;
      if (!tiles || !tiles.length) return;
      var best = tiles[0], cx = p.centerX();
      for (var i = 1; i < tiles.length; i++) {
        if (Math.abs(tiles[i].tx * T + 8 - cx) < Math.abs(best.tx * T + 8 - cx)) best = tiles[i];
      }
      var name = this.world.tileAt(best.tx, best.ty);
      if (name === 'bonus_block') {
        this.world.setTile(best.tx, best.ty, 'used_block');
        this.world.bump(best.tx, best.ty);
        this.coins++;
        sfx('pop');
        this.addShake(2, 6);
        G.fx.coinPop(this, best.tx * T + 8, best.ty * T - 4);
      } else {
        sfx('bump');
      }
    },

    // One-way landing on moving platforms (from above only).
    resolvePlatforms: function (p) {
      p.riding = null;
      if (p.vy < 0) return;
      var prevBottom = p.prevY + p.h, bottom = p.y + p.h;
      for (var i = 0; i < this.platforms.length; i++) {
        var m = this.platforms[i];
        if (p.x >= m.x + m.w || p.x + p.w <= m.x) continue;
        if (prevBottom <= Math.max(m.y, m.prevY) + 0.5 && bottom >= m.y) {
          if (!p.onGround) { p.landed = true; p.landSpeed = p.vy; }
          p.y = m.y - p.h;
          p.vy = 0;
          p.onGround = true;
          p.jumping = false;
          p.riding = m;
          return;
        }
      }
    },

    // Move a rider with its platform (respecting solid tiles).
    carryRider: function (p) {
      var m = p.riding;
      if (!m || !m.dy) return;
      var vx = p.vx, vy = p.vy;
      p.vx = 0; p.vy = m.dy;
      G.physics.move(p, this.world);
      p.vx = vx; p.vy = vy;
    },

    checkHazardTiles: function (p) {
      var hz = G.CONFIG.hazards, w = this.world;
      for (var ty = Math.floor(p.y / T); ty <= Math.floor((p.y + p.h - 0.001) / T); ty++) {
        for (var tx = Math.floor(p.x / T); tx <= Math.floor((p.x + p.w - 0.001) / T); tx++) {
          var t = w.tileAt(tx, ty);
          if (!t || !G.TILE_TYPES[t] || !G.TILE_TYPES[t].hazard) continue;
          var box = { x: tx * T, y: ty * T + hz.spikeTop, w: T, h: hz.spikeHeight };
          if (G.util.overlaps(p, box)) { this.hurtPlayer(box); return; }
        }
      }
    },

    updateEffects: function () {
      var out = [];
      for (var i = 0; i < this.effects.length; i++) if (this.effects[i].update()) out.push(this.effects[i]);
      this.effects = out;
    },

    updatePlaying: function (input) {
      if (input.pressed('pause')) { this.setState('paused'); return; }
      if (this.freeze > 0) { this.freeze--; return; } // hit stop
      var p = this.player, i;
      // Timers tick before anything can set them, so a hit's 90 invulnerable frames all count.
      if (p.invuln > 0) p.invuln--;

      for (i = 0; i < this.platforms.length; i++) this.platforms[i].update(this);
      this.carryRider(p);

      p.update(input, this.world, p.hurtTimer > 0);
      if (p.hurtTimer > 0) p.hurtTimer--;
      this.resolvePlatforms(p);
      this.handleCeiling(p);
      if ((p.landed && p.landSpeed > 3) || p.runStarted) G.fx.dust(this, p.centerX() - p.facing * 4, p.y + p.h);

      for (i = 0; i < this.entities.length; i++) this.entities[i].update(this);
      for (i = 0; i < this.entities.length && this.state === 'playing'; i++) {
        var e = this.entities[i];
        if (!e.remove && e.onPlayer && G.util.overlaps(p, e)) e.onPlayer(this, p);
      }
      if (this.state === 'playing') this.checkHazardTiles(p);
      this.entities = this.entities.filter(function (e) { return !e.remove; });

      this.camera.update(p);
      if (this.state === 'playing' && p.y > this.world.pixelHeight + G.CONFIG.game.fallDeathMargin) this.fallIntoPit();

      this.time++;
    },

    // One fixed 60 Hz update.
    update: function () {
      var input = G.input;
      input.update();
      if (input.pressed('debug')) this.debug = !this.debug;

      switch (this.state) {
        case 'title':
          if (input.pressed('start')) this.start();
          break;
        case 'playing':
          this.updatePlaying(input);
          break;
        case 'paused':
          if (input.pressed('pause')) this.state = 'playing';
          break;
        case 'respawn':
          if (this.stateTime >= G.CONFIG.game.respawnDelay) this.respawn();
          break;
        case 'dead':
          if (input.pressed('start')) this.restart();
          break;
        case 'complete':
          this.updateComplete(input);
          break;
      }

      if (input.pressed('restart') && this.state !== 'title') this.restart();
      if (this.state !== 'paused') {
        this.world.updateBumps();
        this.updateEffects();
        if (this.shakeTime > 0) this.shakeTime--;
      }
      if (G.audio) G.audio.setMusic(this.state === 'playing' || this.state === 'respawn');
      this.stateTime++;
      this.frame++;
    },

    render: function () {
      if (this.ctx) G.render(this.ctx, this);
    },

    // ---- Test hooks ----
    step: function (n) {
      n = n === undefined ? 1 : n;
      for (var i = 0; i < n; i++) this.update();
      this.render();
      return this.snapshot();
    },

    setManual: function (on) { this.manual = !!on; },

    snapshot: function () {
      var p = this.player;
      return {
        state: this.state, frame: this.frame, deaths: this.deaths,
        hearts: this.hearts, coins: this.coins, coinTotal: this.coinTotal, time: this.time, freeze: this.freeze,
        checkpoint: this.checkpoint ? { tx: this.checkpoint.tx, ty: this.checkpoint.ty } : null,
        player: { x: p.x, y: p.y, w: p.w, h: p.h, vx: p.vx, vy: p.vy, onGround: p.onGround,
          facing: p.facing, anim: p.anim, coyote: p.coyote, jumpBuffer: p.jumpBuffer,
          invuln: p.invuln, hurtTimer: p.hurtTimer, riding: !!p.riding },
        camera: { x: this.camera.x, y: this.camera.y },
        entities: this.entities.map(function (e) {
          return { type: e.type, x: e.x, y: e.y, tx: e.tx, ty: e.ty, active: e.active, squashed: e.squashed, activated: e.activated };
        }),
        platforms: this.platforms.map(function (m) { return { x: m.x, y: m.y, topY: m.topY, bottomY: m.bottomY }; }),
        level: { name: this.world.name, cols: this.world.cols, rows: this.world.rows, spawns: this.world.spawns.length }
      };
    }
  };

  game.getState = game.snapshot; // alias used by QA's harness (tests/smoke.js)

  G.game = game;
})(window.G);
