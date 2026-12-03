/* entities.js: entity factory keyed by canonical legend name, plus all entity types.
   Every entity: {type, x, y, w, h, remove} + update(game), draw(ctx, cam), optional onPlayer(game, player).
   Sprites are assumed to face RIGHT and are mirrored when facing left.
   Sprites are drawn bottom-centered on the entity's tile cell / hitbox and may be larger than 16x16. */
window.G = window.G || {};
(function (G) {
  'use strict';

  var T = 16;
  var U = G.util;

  // Hitbox of size w x h, centered horizontally in the spawn cell, bottom on the cell bottom.
  function placeInCell(e, spawn, w, h) {
    e.w = w; e.h = h;
    e.x = spawn.x + (T - w) / 2;
    e.y = spawn.y + T - h;
    e.tx = spawn.tx; e.ty = spawn.ty;
  }

  function cellBox(e) { return { x: e.tx * T, y: e.ty * T, w: T, h: T }; }

  function fallbackRect(ctx, e, cam, color) {
    ctx.fillStyle = color;
    ctx.fillRect(Math.round(e.x - cam.x), Math.round(e.y - cam.y), e.w, e.h);
  }

  // Enemies wait until they come near the screen, so the level plays the same however fast the player is.
  function nearView(e, game) {
    var m = G.CONFIG.game.activationMargin, cam = game.camera;
    return e.x + e.w > cam.x - m && e.x < cam.x + G.VIEW_W + m;
  }

  // ---------- Moss Muncher: walker, turns at walls and ledges, stompable ----------
  function MossMuncher(spawn) {
    this.type = 'moss_muncher';
    placeInCell(this, spawn, 14, 12);
    this.vx = 0; this.vy = 0; this.dir = -1;
    this.onGround = false; this.active = false; this.squashed = false;
    this.t = 0; this.remove = false;
  }
  MossMuncher.prototype.update = function (game) {
    var c = G.CONFIG.enemies, world = game.world;
    this.t++;
    if (this.squashed) { if (this.t >= c.muncherSquashFrames) this.remove = true; return; }
    if (!this.active) { if (!nearView(this, game)) return; this.active = true; }
    this.vx = this.dir * c.muncherSpeed;
    this.vy = Math.min(this.vy + G.CONFIG.player.gravity, G.CONFIG.player.maxFallSpeed);
    var hit = G.physics.move(this, world);
    this.onGround = hit.hitY === 1;
    if (hit.hitY) this.vy = 0;
    if (hit.hitX) {
      this.dir = -this.dir;
    } else if (this.onGround) {
      var frontX = this.dir > 0 ? this.x + this.w : this.x - 1;
      if (!world.isSolid(Math.floor(frontX / T), Math.floor((this.y + this.h + 1) / T))) this.dir = -this.dir;
    }
    if (this.y > world.pixelHeight + 32) this.remove = true;
  };
  MossMuncher.prototype.onPlayer = function (game, p) {
    if (this.squashed) return;
    var c = G.CONFIG.enemies;
    // Stomp: player is falling and its feet were at or above the enemy's top last frame (small tolerance).
    // Two enemies stomped in the same frame both count.
    if (p.stompFrame === game.frame || (p.vy > 0 && p.prevY + p.h <= this.y + c.stompTolerance)) {
      this.squashed = true; this.t = 0; this.vx = 0;
      game.stompBounce(this);
    } else {
      game.hurtPlayer(this);
    }
  };
  MossMuncher.prototype.draw = function (ctx, cam) {
    if (this.squashed) {
      var s = G.gfx.size('moss_muncher');
      if (s) {
        var h = Math.max(2, Math.round(s.h / 2));
        G.gfx.drawScaled(ctx, 'moss_muncher', 0, this.x + this.w / 2 - s.w / 2 - cam.x, this.y + this.h - h - cam.y, s.w, h, this.dir > 0);
      } else {
        ctx.fillStyle = '#4e9b45';
        ctx.fillRect(Math.round(this.x - cam.x), Math.round(this.y + this.h - 4 - cam.y), this.w, 4);
      }
      return;
    }
    if (!G.gfx.drawAnchored(ctx, 'moss_muncher', G.gfx.frameAt('moss_muncher', this.t, 4), this, cam, this.dir > 0)) {
      fallbackRect(ctx, this, cam, '#8bc34a');
    }
  };

  // ---------- Breezebit: flying patrol ±3 tiles with a sine bob; cannot be stomped ----------
  function Breezebit(spawn) {
    this.type = 'breezebit';
    placeInCell(this, spawn, 12, 10);
    this.y -= 3; // fly in the middle of the cell
    this.baseX = this.x; this.baseY = this.y;
    this.offset = 0; this.dir = -1; this.t = 0;
    this.active = false; this.remove = false;
  }
  Breezebit.prototype.update = function (game) {
    var c = G.CONFIG.enemies;
    if (!this.active) { if (!nearView(this, game)) return; this.active = true; }
    this.offset += this.dir * c.breezebitSpeed;
    if (this.offset <= -c.breezebitRange) { this.offset = -c.breezebitRange; this.dir = 1; }
    else if (this.offset >= c.breezebitRange) { this.offset = c.breezebitRange; this.dir = -1; }
    this.t++;
    this.x = this.baseX + this.offset;
    this.y = this.baseY + Math.sin(this.t * 2 * Math.PI / c.breezebitBobPeriod) * c.breezebitBob;
  };
  Breezebit.prototype.onPlayer = function (game) { game.hurtPlayer(this); };
  Breezebit.prototype.draw = function (ctx, cam) {
    if (!G.gfx.drawAnchored(ctx, 'breezebit', G.gfx.frameAt('breezebit', this.t, 8), this, cam, this.dir > 0)) {
      fallbackRect(ctx, this, cam, '#e85d75');
    }
  };

  // ---------- Prickle Pod: stationary, damages from every side ----------
  function PricklePod(spawn) {
    this.type = 'prickle_pod';
    placeInCell(this, spawn, 12, 12);
    this.remove = false;
  }
  PricklePod.prototype.update = function () {};
  PricklePod.prototype.onPlayer = function (game) { game.hurtPlayer(this); };
  PricklePod.prototype.draw = function (ctx, cam) {
    if (!G.gfx.drawAnchored(ctx, 'prickle_pod', 0, cellBox(this), cam)) fallbackRect(ctx, this, cam, '#ff8a5b');
  };

  // ---------- Coin ----------
  function Coin(spawn) {
    this.type = 'coin';
    placeInCell(this, spawn, 10, 12);
    this.y -= 2;
    this.remove = false;
  }
  Coin.prototype.update = function () {};
  Coin.prototype.onPlayer = function (game) { game.collectCoin(this); };
  Coin.prototype.draw = function (ctx, cam, game) {
    if (!G.gfx.drawAnchored(ctx, 'coin_spin', G.gfx.frameAt('coin_spin', game.frame, 8), cellBox(this), cam)) {
      ctx.fillStyle = '#ffc857';
      ctx.fillRect(Math.round(this.x + 1 - cam.x), Math.round(this.y - cam.y), this.w - 2, this.h);
    }
  };

  // ---------- Checkpoint: touch to activate; sets the respawn point and refills hearts once ----------
  function Checkpoint(spawn) {
    this.type = 'checkpoint';
    this.tx = spawn.tx; this.ty = spawn.ty;
    this.x = spawn.x + 2; this.w = 12;
    this.h = 32; this.y = spawn.y + T - this.h; // tall trigger so a jump can't skip it
    this.activated = false; this.t = 0; this.remove = false;
  }
  Checkpoint.prototype.update = function () { this.t++; };
  Checkpoint.prototype.onPlayer = function (game) { if (!this.activated) game.activateCheckpoint(this); };
  Checkpoint.prototype.draw = function (ctx, cam) {
    var name = this.activated ? 'checkpoint_active' : 'checkpoint_inactive';
    if (G.gfx.drawAnchored(ctx, name, G.gfx.frameAt(name, this.t, 6), cellBox(this), cam)) return;
    var bx = Math.round(this.tx * T + 7 - cam.x), by = Math.round(this.ty * T + T - cam.y);
    ctx.fillStyle = '#f7f4d5'; ctx.fillRect(bx, by - 28, 2, 28);
    ctx.fillStyle = this.activated ? '#ffc857' : '#8b5fbf'; ctx.fillRect(bx + 2, by - 28, 8, 6);
  };

  // ---------- Goal flag / beacon ----------
  function Goal(spawn) {
    this.type = 'goal';
    this.tx = spawn.tx; this.ty = spawn.ty;
    this.x = spawn.x + 4; this.w = 8;
    this.h = 64; this.y = spawn.y + T - this.h;
    this.t = 0; this.remove = false;
  }
  Goal.prototype.update = function () { this.t++; };
  Goal.prototype.onPlayer = function (game) { game.reachGoal(this); };
  Goal.prototype.draw = function (ctx, cam) {
    if (G.gfx.drawAnchored(ctx, 'goal_flag', G.gfx.frameAt('goal_flag', this.t, 4), cellBox(this), cam)) return;
    var bx = Math.round(this.tx * T + 7 - cam.x), by = Math.round(this.ty * T + T - cam.y);
    ctx.fillStyle = '#f7f4d5'; ctx.fillRect(bx, by - 48, 2, 48);
    ctx.fillStyle = '#ffc857'; ctx.fillRect(bx + 2, by - 48, 12, 8);
  };

  // ---------- Moving platform: vertical between two `m` markers in one column; one-way, carries the player ----------
  function MovingPlatform(tx, topTy, bottomTy) {
    var c = G.CONFIG.platform;
    this.type = 'moving_platform';
    this.tx = tx;
    this.w = c.width; this.h = c.height;
    this.x = tx * T;
    this.topY = topTy * T; this.bottomY = bottomTy * T;
    this.y = this.bottomY; this.prevY = this.y; this.dy = 0;
    this.dir = -1; this.pause = 0; this.t = 0; this.remove = false;
  }
  MovingPlatform.prototype.update = function () {
    var c = G.CONFIG.platform;
    this.prevY = this.y;
    this.t++;
    if (this.topY !== this.bottomY) {
      if (this.pause > 0) this.pause--;
      else {
        this.y += this.dir * c.speed;
        if (this.y <= this.topY) { this.y = this.topY; this.dir = 1; this.pause = c.pauseFrames; }
        else if (this.y >= this.bottomY) { this.y = this.bottomY; this.dir = -1; this.pause = c.pauseFrames; }
      }
    }
    this.dy = this.y - this.prevY;
  };
  MovingPlatform.prototype.draw = function (ctx, cam) {
    if (G.gfx.draw(ctx, 'moving_platform', G.gfx.frameAt('moving_platform', this.t, 6), this.x - cam.x, this.y - cam.y)) return;
    ctx.fillStyle = '#b9e8d2'; ctx.fillRect(Math.round(this.x - cam.x), Math.round(this.y - cam.y), this.w, this.h);
    ctx.fillStyle = '#57c7a3'; ctx.fillRect(Math.round(this.x - cam.x), Math.round(this.y - cam.y + this.h - 2), this.w, 2);
  };

  G.ENTITY_FACTORY = {
    moss_muncher: function (s) { return new MossMuncher(s); },
    breezebit: function (s) { return new Breezebit(s); },
    prickle_pod: function (s) { return new PricklePod(s); },
    coin: function (s) { return new Coin(s); },
    checkpoint: function (s) { return new Checkpoint(s); },
    goal: function (s) { return new Goal(s); }
  };

  // Builds entity and platform lists from world.spawns.
  G.spawnEntities = function (world) {
    var entities = [], platforms = [], columns = {};
    for (var i = 0; i < world.spawns.length; i++) {
      var s = world.spawns[i];
      if (s.type === 'player_start') continue;
      if (s.type === 'moving_platform') { (columns[s.tx] = columns[s.tx] || []).push(s.ty); continue; }
      var make = G.ENTITY_FACTORY[s.type];
      if (make) entities.push(make(s));
      else U.warnOnce('entity:' + s.type, 'No entity implementation for "' + s.type + '"; skipped.');
    }
    // Markers in the same column pair up top-to-bottom (1st+2nd, 3rd+4th, ...); a lone marker is a static platform.
    for (var tx in columns) {
      var ys = columns[tx].sort(function (a, b) { return a - b; });
      for (var j = 0; j < ys.length; j += 2) {
        platforms.push(new MovingPlatform(+tx, ys[j], j + 1 < ys.length ? ys[j + 1] : ys[j]));
      }
    }
    return { entities: entities, platforms: platforms };
  };
})(window.G);
