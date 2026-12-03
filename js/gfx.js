/* gfx.js: builds G.SPRITE_DATA into offscreen canvases (plus mirrored copies) and provides animation helpers. */
window.G = window.G || {};
(function (G) {
  'use strict';

  function makeCanvas(w, h) {
    var c = document.createElement('canvas');
    c.width = w; c.height = h;
    return c;
  }

  // Same shape, all opaque pixels white (damage flash).
  function silhouette(src) {
    var c = makeCanvas(src.width, src.height), ctx = c.getContext('2d');
    ctx.drawImage(src, 0, 0);
    ctx.globalCompositeOperation = 'source-in';
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, c.width, c.height);
    return c;
  }

  function isFlat(frames) {
    for (var i = 0; i < frames.length; i++) {
      var rows = frames[i];
      if (!Array.isArray(rows) || !rows.length || rows.length * rows[0].length < 64) return false;
      var ch = rows[0].charAt(0);
      if (ch === '.' || ch === ' ') return false;
      for (var y = 0; y < rows.length; y++) {
        if (rows[y].length !== rows[0].length) return false;
        for (var x = 0; x < rows[y].length; x++) if (rows[y].charAt(x) !== ch) return false;
      }
    }
    return true;
  }

  function pick(f, flip, white) {
    return white ? (flip ? f.whiteFlipped : f.white) : (flip ? f.flipped : f.canvas);
  }

  function buildFrame(name, idx, rows, palette) {
    var h = rows.length, w = 0, x, y;
    for (y = 0; y < h; y++) w = Math.max(w, rows[y].length);
    for (y = 0; y < h; y++) {
      if (rows[y].length !== w) G.util.warnOnce('ragged:' + name, 'Sprite "' + name + '" frame ' + idx + ' has rows of unequal length; padding with transparent pixels.');
    }
    var c = makeCanvas(Math.max(w, 1), Math.max(h, 1));
    var ctx = c.getContext('2d');
    for (y = 0; y < h; y++) {
      var row = rows[y];
      for (x = 0; x < row.length; x++) {
        var ch = row.charAt(x);
        if (!(ch in palette)) {
          if (ch !== '.' && ch !== ' ') G.util.warnOnce('pal:' + ch, 'Sprite palette has no entry for "' + ch + '" (used in "' + name + '"); drawing it as transparent.');
          continue;
        }
        var col = palette[ch];
        if (!col) continue; // null = transparent
        ctx.fillStyle = col;
        ctx.fillRect(x, y, 1, 1);
      }
    }
    var f = makeCanvas(c.width, c.height);
    var fctx = f.getContext('2d');
    fctx.translate(c.width, 0);
    fctx.scale(-1, 1);
    fctx.drawImage(c, 0, 0);
    return { canvas: c, flipped: f, white: silhouette(c), whiteFlipped: silhouette(f), w: c.width, h: c.height };
  }

  G.gfx = {
    sprites: {}, // name -> [ {canvas, flipped, w, h}, ... ]

    build: function (data) {
      this.sprites = {};
      if (!data || !data.sprites) {
        console.warn('G.SPRITE_DATA missing; using placeholder rectangles.');
        return;
      }
      var palette = data.palette || {}, flat = [];
      for (var name in data.sprites) {
        var frames = data.sprites[name];
        if (!Array.isArray(frames) || frames.length === 0) continue;
        // Accept a single frame given as a plain array of strings.
        if (typeof frames[0] === 'string') frames = [frames];
        var out = [];
        for (var i = 0; i < frames.length; i++) {
          if (Array.isArray(frames[i]) && frames[i].length) out.push(buildFrame(name, i, frames[i], palette));
        }
        if (!out.length) continue;
        // A sprite whose every frame is one solid colour block (>= 64 px) is placeholder art: skip it so
        // the code-drawn fallback is used instead. Real pixel art is picked up automatically.
        if (isFlat(frames)) { flat.push(name); continue; }
        this.sprites[name] = out;
      }
      if (flat.length) console.info('Placeholder (flat colour) sprites skipped, using code fallbacks: ' + flat.join(', '));
    },

    has: function (name) { return !!this.sprites[name]; },

    frameCount: function (name) { var s = this.sprites[name]; return s ? s.length : 0; },

    // Frame index for an animation running at `fps` frames per second, given a tick counter at 60 Hz.
    frameAt: function (name, tick, fps, loop) {
      var n = this.frameCount(name);
      if (n <= 1) return 0;
      var i = Math.floor(tick * fps / G.FPS);
      return loop === false ? Math.min(i, n - 1) : i % n;
    },

    // Draws the frame with its top-left corner at (x, y), snapped to whole pixels. Returns false if the sprite is missing.
    draw: function (ctx, name, frame, x, y, flip, white) {
      var s = this.sprites[name];
      if (!s) return false;
      var f = s[(frame || 0) % s.length];
      ctx.drawImage(pick(f, flip, white), Math.round(x), Math.round(y));
      return true;
    },

    // Draws stretched to w x h (squash and stretch).
    drawScaled: function (ctx, name, frame, x, y, w, h, flip, white) {
      var s = this.sprites[name];
      if (!s) return false;
      var f = s[(frame || 0) % s.length];
      ctx.drawImage(pick(f, flip, white), Math.round(x), Math.round(y), Math.round(w), Math.round(h));
      return true;
    },

    // Draws a sprite bottom-centered on box {x, y, w, h} (entity anchoring). Returns false if missing.
    drawAnchored: function (ctx, name, frame, box, cam, flip, white) {
      var size = this.size(name);
      if (!size) return false;
      return this.draw(ctx, name, frame, box.x + box.w / 2 - size.w / 2 - cam.x, box.y + box.h - size.h - cam.y, flip, white);
    },

    size: function (name) {
      var s = this.sprites[name];
      return s ? { w: s[0].w, h: s[0].h } : null;
    }
  };
})(window.G);
