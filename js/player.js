/* player.js: player controller (acceleration, run, variable-height jump, coyote time, jump buffer). */
window.G = window.G || {};
(function (G) {
  'use strict';

  var U = G.util;

  G.Player = function (world) {
    var c = G.CONFIG.player;
    this.w = c.width;
    this.h = c.height;
    this.spawnAt(world.playerStart.tx, world.playerStart.ty);
  };

  // Stand the player on the bottom of tile (tx, ty), centered horizontally.
  G.Player.prototype.spawnAt = function (tx, ty) {
    var T = G.TILE;
    this.x = tx * T + (T - this.w) / 2;
    this.y = (ty + 1) * T - this.h;
    this.vx = 0;
    this.vy = 0;
    this.facing = 1;
    this.onGround = false;
    this.jumping = false;   // rising from a jump (so the jump-cut applies)
    this.coyote = 0;
    this.jumpBuffer = 0;
    this.anim = 'idle';
    this.animTime = 0;
    this.prevY = this.y;
    this.invuln = 0;        // frames of invulnerability left (blinking)
    this.hurtTimer = 0;     // frames of knockback with no player control
    this.riding = null;     // moving platform the player stands on
    this.ceilingTiles = [];
    this.landed = false;    // true on the frame the player touches down
    this.landSpeed = 0;
    this.squash = 0;        // frames of landing squash left (visual only)
    this.stretch = 0;       // frames of jump stretch left (visual only)
    this.runStarted = false; // true on the frame Pip starts running from (near) standstill (dust puff)
  };

  // locked = no control (knockback after a hit).
  G.Player.prototype.update = function (input, world, locked) {
    var c = G.CONFIG.player;
    var wasOnGround = this.onGround, prevVx = this.vx;
    if (this.squash > 0) this.squash--;
    if (this.stretch > 0) this.stretch--;

    // Horizontal movement
    var dir = locked ? 0 : (input.held('right') ? 1 : 0) - (input.held('left') ? 1 : 0);
    var running = input.held('run');
    var maxSpeed = running ? c.runSpeed : c.walkSpeed;
    if (dir !== 0) {
      var a;
      if (this.onGround) a = (this.vx * dir < 0) ? c.turnAccel : (running ? c.runAccel : c.accel);
      else a = c.airAccel;
      if (this.vx * dir < maxSpeed) this.vx = U.approach(this.vx, dir * maxSpeed, a);
      else if (this.onGround) this.vx = U.approach(this.vx, dir * maxSpeed, c.friction); // let go of run: ease down
      this.facing = dir;
    } else {
      if (this.onGround) this.vx = U.approach(this.vx, 0, c.friction);
      else this.vx = Math.abs(this.vx) < 0.01 ? 0 : this.vx * c.airDrag;
    }

    // Jump timers
    if (this.onGround) this.coyote = c.coyoteFrames;
    else if (this.coyote > 0) this.coyote--;
    if (input.pressed('jump') && !locked) this.jumpBuffer = c.jumpBufferFrames;
    else if (this.jumpBuffer > 0) this.jumpBuffer--;

    if (this.jumpBuffer > 0 && this.coyote > 0) {
      this.vy = c.jumpVelocity - c.runJumpBonus * Math.min(1, Math.abs(this.vx) / c.runSpeed);
      this.jumping = true;
      this.stretch = 3;
      this.onGround = false;
      this.coyote = 0;
      this.jumpBuffer = 0;
      if (G.audio) G.audio.play('jump');
    }

    // Variable jump height: releasing jump while rising cuts the upward speed.
    if (this.jumping) {
      if (!input.held('jump') && this.vy < c.jumpCutVelocity) {
        this.vy = c.jumpCutVelocity;
        this.jumping = false;
      } else if (this.vy >= 0) {
        this.jumping = false;
      }
    }

    // Gravity
    this.vy = Math.min(this.vy + c.gravity, c.maxFallSpeed);

    // Move + collide
    this.prevY = this.y;
    var fallSpeed = this.vy;
    var hit = G.physics.move(this, world);
    if (hit.hitX) this.vx = 0;
    this.onGround = hit.hitY === 1;
    if (hit.hitY !== 0) this.vy = 0;
    this.ceilingTiles = hit.ceilingTiles; // game.js reacts to head bumps (bonus blocks)
    if (hit.hitY === -1) this.jumping = false;
    this.landed = this.onGround && !wasOnGround;
    this.landSpeed = this.landed ? fallSpeed : 0;
    if (this.landed && fallSpeed > 1.5) this.squash = 4;
    this.runStarted = this.onGround && dir !== 0 && Math.abs(prevVx) < 0.2 && Math.abs(this.vx) >= 0.1;

    this.updateAnim(dir);
  };

  G.Player.prototype.updateAnim = function (dir) {
    var next;
    if (this.hurtTimer > 0) next = 'hurt';
    else if (!this.onGround) next = this.vy < 0 ? 'jump' : 'fall';
    else if (dir !== 0 && this.vx * dir < 0) next = 'skid';
    else if (Math.abs(this.vx) > 0.05) next = 'run';
    else next = 'idle';
    if (next !== this.anim) { this.anim = next; this.animTime = 0; }
    // Run animation speeds up with horizontal speed.
    this.animTime += next === 'run' ? Math.max(0.5, Math.abs(this.vx) / G.CONFIG.player.walkSpeed) : 1;
  };

  // Sprite name for the current animation, falling back through simpler animations if the Designer omits one.
  var FALLBACKS = { hurt: ['player_hurt', 'player_fall', 'player_idle'], skid: ['player_skid', 'player_run', 'player_idle'], jump: ['player_jump', 'player_idle'],
    fall: ['player_fall', 'player_jump', 'player_idle'], run: ['player_run', 'player_idle'], idle: ['player_idle'] };

  // white = draw as a white silhouette (hit flash).
  G.Player.prototype.draw = function (ctx, cam, white) {
    if (this.invuln > 0 && !white && Math.floor(this.invuln / 4) % 2 === 1) return; // blink
    var list = FALLBACKS[this.anim] || ['player_idle'];
    for (var i = 0; i < list.length; i++) {
      var name = list[i];
      if (G.gfx.has(name)) {
        var size = G.gfx.size(name);
        var fps = name === 'player_run' ? 12 : (name === 'player_hurt' ? 10 : 3);
        var frame = G.gfx.frameAt(name, this.animTime, fps);
        // Sprite is centered on the hitbox horizontally and bottom-aligned with it.
        // Squash and stretch (DESIGN: 14x12 on landing, 12x18 at jump launch, relative to the 12x14 body).
        var w = size.w, h = size.h;
        if (this.squash > 0) { w = Math.round(size.w * 14 / 12); h = Math.round(size.h * 12 / 14); }
        else if (this.stretch > 0) { h = Math.round(size.h * 18 / 14); }
        var sx = this.x + this.w / 2 - w / 2 - cam.x;
        var sy = this.y + this.h - h - cam.y;
        if (w === size.w && h === size.h) G.gfx.draw(ctx, name, frame, sx, sy, this.facing < 0, white);
        else G.gfx.drawScaled(ctx, name, frame, sx, sy, w, h, this.facing < 0, white);
        return;
      }
    }
    ctx.fillStyle = white ? '#ffffff' : '#e43b44';
    ctx.fillRect(Math.round(this.x - cam.x), Math.round(this.y - cam.y), this.w, this.h);
  };

  G.Player.prototype.centerX = function () { return this.x + this.w / 2; };
  G.Player.prototype.centerY = function () { return this.y + this.h / 2; };
})(window.G);
