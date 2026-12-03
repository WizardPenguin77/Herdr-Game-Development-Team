/* render.js: draws a frame from game state. Never mutates game state. */
window.G = window.G || {};
(function (G) {
  'use strict';

  var T = 16;
  var skyCache = { key: null, grad: null };

  function drawSky(ctx, theme) {
    var sky = (theme && theme.sky) || ['#58b8d8', '#ffe7a3'];
    if (typeof sky === 'string') sky = [sky];
    var key = sky.join(',');
    if (skyCache.key !== key) {
      var g = ctx.createLinearGradient(0, 0, 0, G.VIEW_H);
      for (var i = 0; i < sky.length; i++) g.addColorStop(sky.length === 1 ? 0 : i / (sky.length - 1), sky[i]);
      skyCache = { key: key, grad: g };
    }
    ctx.fillStyle = skyCache.grad;
    ctx.fillRect(0, 0, G.VIEW_W, G.VIEW_H);
  }

  // Sprite lookup per tile: tile_<name>, then <name>. Ground uses tile_ground_top when the tile above isn't ground.
  function drawTileSprite(ctx, world, name, tx, ty, px, py) {
    if (name === 'ground' && world.tileAt(tx, ty - 1) !== 'ground' && G.gfx.draw(ctx, 'tile_ground_top', 0, px, py)) return true;
    return G.gfx.draw(ctx, 'tile_' + name, 0, px, py) || G.gfx.draw(ctx, name, 0, px, py);
  }

  function drawTiles(ctx, world, cam) {
    var x0 = Math.max(0, Math.floor(cam.x / T)), x1 = Math.min(world.cols - 1, Math.floor((cam.x + G.VIEW_W) / T));
    var y0 = Math.max(0, Math.floor(cam.y / T)), y1 = Math.min(world.rows - 1, Math.floor((cam.y + G.VIEW_H) / T));
    for (var ty = y0; ty <= y1; ty++) {
      for (var tx = x0; tx <= x1; tx++) {
        var name = world.tiles[ty][tx];
        if (!name) continue;
        var px = tx * T - cam.x, py = ty * T - cam.y + world.bumpOffset(tx, ty);
        if (drawTileSprite(ctx, world, name, tx, ty, px, py)) continue;
        var type = G.TILE_TYPES[name];
        if (!type) continue; // unknown decoration without a sprite: draw nothing
        if (type.hazard) { // placeholder spikes: triangles in the hitbox area
          ctx.fillStyle = type.color;
          for (var k = 0; k < 4; k++) {
            ctx.beginPath();
            ctx.moveTo(px + k * 4, py + 8); ctx.lineTo(px + k * 4 + 2, py); ctx.lineTo(px + k * 4 + 4, py + 8);
            ctx.fill();
          }
          continue;
        }
        ctx.fillStyle = type.color;
        ctx.fillRect(px, py, T, T);
        if (type.top && !world.isSolid(tx, ty - 1)) { ctx.fillStyle = type.top; ctx.fillRect(px, py, T, 4); }
        ctx.fillStyle = 'rgba(0,0,0,0.18)';
        ctx.fillRect(px, py + T - 1, T, 1);
        ctx.fillRect(px + T - 1, py, 1, T);
      }
    }
  }

  function onScreen(e, cam) {
    return e.x + e.w > cam.x - 32 && e.x < cam.x + G.VIEW_W + 32;
  }

  function text(ctx, s, x, y, color, align) {
    ctx.font = 'bold 8px monospace';
    ctx.textAlign = align || 'left';
    ctx.textBaseline = 'top';
    ctx.fillStyle = '#172038';
    ctx.fillText(s, x + 1, y + 1);
    ctx.fillStyle = color || '#ffffff';
    ctx.fillText(s, x, y);
  }

  function dim(ctx, a) {
    ctx.fillStyle = 'rgba(23,32,56,' + (a || 0.55) + ')';
    ctx.fillRect(0, 0, G.VIEW_W, G.VIEW_H);
  }

  function pad(n, len) { var s = String(n); while (s.length < len) s = '0' + s; return s; }

  G.formatTime = function (frames) {
    var sec = Math.floor(frames / G.FPS);
    return pad(Math.floor(sec / 60), 2) + ':' + pad(sec % 60, 2);
  };

  function drawHeart(ctx, x, y, full) {
    if (G.gfx.draw(ctx, full ? 'heart_full' : 'heart_empty', 0, x, y)) return;
    ctx.fillStyle = full ? '#e85d75' : '#51457a';
    ctx.fillRect(x + 1, y + 1, 2, 2); ctx.fillRect(x + 4, y + 1, 2, 2);
    ctx.fillRect(x, y + 2, 7, 2); ctx.fillRect(x + 1, y + 4, 5, 1); ctx.fillRect(x + 2, y + 5, 3, 1); ctx.fillRect(x + 3, y + 6, 1, 1);
  }

  // HUD: hearts top-left, coins top-center, time top-right, on a translucent strip.
  function drawHud(ctx, game) {
    ctx.fillStyle = 'rgba(23,32,56,0.45)';
    ctx.fillRect(0, 0, G.VIEW_W, 14);
    var max = G.CONFIG.health.maxHearts;
    for (var i = 0; i < max; i++) drawHeart(ctx, 4 + i * 11, 3, i < game.hearts);
    text(ctx, 'COINS ' + pad(game.coins, 3), G.VIEW_W / 2, 3, '#ffc857', 'center');
    text(ctx, 'TIME ' + G.formatTime(game.time), G.VIEW_W - 4, 3, '#f7f4d5', 'right');
  }

  function drawDebug(ctx, game, cam) {
    var p = game.player, i;
    ctx.lineWidth = 1;
    ctx.strokeStyle = '#00ff00';
    ctx.strokeRect(Math.round(p.x - cam.x) + 0.5, Math.round(p.y - cam.y) + 0.5, p.w - 1, p.h - 1);
    var boxes = game.entities.concat(game.platforms);
    ctx.strokeStyle = '#ff00ff';
    for (i = 0; i < boxes.length; i++) {
      var e = boxes[i];
      ctx.strokeRect(Math.round(e.x - cam.x) + 0.5, Math.round(e.y - cam.y) + 0.5, e.w - 1, e.h - 1);
    }
    var lines = [
      'fps ' + game.fps.toFixed(0) + '  frame ' + game.frame + '  state ' + game.state,
      'pos ' + p.x.toFixed(1) + ',' + p.y.toFixed(1) + '  vel ' + p.vx.toFixed(2) + ',' + p.vy.toFixed(2),
      'ground ' + p.onGround + '  coyote ' + p.coyote + '  buf ' + p.jumpBuffer + '  inv ' + p.invuln + '  anim ' + p.anim
    ];
    for (i = 0; i < lines.length; i++) text(ctx, lines[i], 4, 18 + i * 10, '#9effa0');
  }

  G.render = function (ctx, game) {
    var world = game.world, i;
    var cam = { x: Math.round(game.camera.x), y: Math.round(game.camera.y) };
    ctx.imageSmoothingEnabled = false;
    drawSky(ctx, world.theme);
    G.background.draw(ctx, cam.x, game.frame);
    drawTiles(ctx, world, cam);
    for (i = 0; i < game.platforms.length; i++) game.platforms[i].draw(ctx, cam, game);
    for (i = 0; i < game.entities.length; i++) {
      if (onScreen(game.entities[i], cam)) game.entities[i].draw(ctx, cam, game);
    }
    if (game.state !== 'respawn') game.player.draw(ctx, cam, game.freeze > 0);
    for (i = 0; i < game.effects.length; i++) game.effects[i].draw(ctx, cam);

    if (game.state !== 'title') drawHud(ctx, game);

    var cx = G.VIEW_W / 2;
    if (game.state === 'title') {
      dim(ctx);
      text(ctx, world.name.toUpperCase(), cx, 80, '#ffc857', 'center');
      if (Math.floor(game.frame / 30) % 2 === 0) text(ctx, 'PRESS ENTER TO START', cx, 130, '#ffffff', 'center');
      text(ctx, 'ARROWS/AD MOVE  SPACE/Z JUMP  SHIFT/X RUN', cx, 200, '#9be7e5', 'center');
    } else if (game.state === 'paused') {
      dim(ctx);
      text(ctx, 'PAUSED', cx, 104, '#ffffff', 'center');
      text(ctx, 'P/ESC RESUME  -  R RESTART', cx, 124, '#9be7e5', 'center');
    } else if (game.state === 'respawn') {
      dim(ctx, Math.min(0.6, game.stateTime / 30));
    } else if (game.state === 'dead') {
      dim(ctx, 0.7);
      text(ctx, 'PIP FELL SHORT', cx, 100, '#e85d75', 'center');
      text(ctx, 'ENTER/R TRY AGAIN', cx, 124, '#ffffff', 'center');
    } else if (game.state === 'complete') {
      dim(ctx);
      text(ctx, 'SUNMEADOW SHINES!', cx, 92, '#ffc857', 'center');
      text(ctx, 'COINS ' + pad(game.coins, 3) + '   TIME ' + G.formatTime(game.time), cx, 112, '#f7f4d5', 'center');
      text(ctx, 'ENTER/R PLAY AGAIN', cx, 132, '#ffffff', 'center');
    }

    if (game.debug) drawDebug(ctx, game, cam);
  };

  // Shown if the game failed to start, so problems are visible instead of a black screen.
  G.renderError = function (ctx, msg) {
    ctx.fillStyle = '#172038';
    ctx.fillRect(0, 0, G.VIEW_W, G.VIEW_H);
    text(ctx, 'ERROR: ' + msg, 4, 4, '#ff6b6b');
  };
})(window.G);
