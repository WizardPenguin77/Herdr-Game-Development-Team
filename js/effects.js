/* effects.js: short-lived visual effects (particles, sprite one-shots, popups). No gameplay effect, no collision. */
window.G = window.G || {};
(function (G) {
  'use strict';

  // Each effect: update() returns false when finished; draw(ctx, cam).
  function Particle(x, y, vx, vy, color, life, gravity) {
    this.x = x; this.y = y; this.vx = vx; this.vy = vy;
    this.color = color; this.life = life; this.gravity = gravity || 0;
  }
  Particle.prototype.update = function () {
    this.x += this.vx; this.y += this.vy; this.vy += this.gravity;
    return --this.life > 0;
  };
  Particle.prototype.draw = function (ctx, cam) {
    ctx.fillStyle = this.color;
    ctx.fillRect(Math.round(this.x - cam.x), Math.round(this.y - cam.y), 1, 1);
  };

  // Plays a sprite animation once, centered at (x, y).
  function SpriteFx(name, x, y, fps, life) {
    this.name = name; this.x = x; this.y = y; this.fps = fps; this.t = 0;
    this.life = life || Math.ceil(G.gfx.frameCount(name) * G.FPS / fps);
  }
  SpriteFx.prototype.update = function () { return ++this.t < this.life; };
  SpriteFx.prototype.draw = function (ctx, cam) {
    var s = G.gfx.size(this.name);
    G.gfx.draw(ctx, this.name, G.gfx.frameAt(this.name, this.t, this.fps, false), this.x - s.w / 2 - cam.x, this.y - s.h / 2 - cam.y);
  };

  // "+1" popup that rises and disappears within 36 frames (DESIGN: under 0.7 s).
  function Popup(text, x, y) { this.text = text; this.x = x; this.y = y; this.t = 0; }
  Popup.prototype.update = function () { this.y -= 0.5; return ++this.t < 36; };
  Popup.prototype.draw = function (ctx, cam) {
    var x = Math.round(this.x - cam.x), y = Math.round(this.y - cam.y);
    if (G.gfx.has('plus_one')) {
      var s = G.gfx.size('plus_one');
      G.gfx.draw(ctx, 'plus_one', 0, x - s.w / 2, y - s.h / 2);
      return;
    }
    ctx.font = 'bold 8px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#172038';
    ctx.fillText(this.text, x + 1, y + 1);
    ctx.fillStyle = '#ffe7a3';
    ctx.fillText(this.text, x, y);
  };

  // A coin that pops out of a bonus block, arcs up and vanishes into a sparkle.
  function CoinPop(game, x, y) { this.game = game; this.x = x; this.y = y; this.vy = -3.6; this.t = 0; }
  CoinPop.prototype.update = function () {
    this.y += this.vy; this.vy += 0.25; this.t++;
    if (this.t >= 22) { G.fx.sparkle(this.game, this.x, this.y); G.fx.popup(this.game, '+1', this.x, this.y - 6); return false; }
    return true;
  };
  CoinPop.prototype.draw = function (ctx, cam) {
    if (!G.gfx.drawAnchored(ctx, 'coin_spin', G.gfx.frameAt('coin_spin', this.t, 16), { x: this.x - 6, y: this.y - 8, w: 12, h: 16 }, cam)) {
      ctx.fillStyle = '#ffc857';
      ctx.fillRect(Math.round(this.x - 4 - cam.x), Math.round(this.y - 6 - cam.y), 8, 12);
    }
  };

  function burst(game, x, y, colors, n, speed, gravity, life) {
    for (var i = 0; i < n; i++) {
      var a = (i / n) * Math.PI * 2 + Math.random() * 0.5;
      var sp = speed * (0.6 + Math.random() * 0.6);
      game.effects.push(new Particle(x, y, Math.cos(a) * sp, Math.sin(a) * sp, colors[i % colors.length], life, gravity));
    }
  }

  G.fx = {
    sparkle: function (game, x, y) {
      if (G.gfx.has('coin_sparkle')) game.effects.push(new SpriteFx('coin_sparkle', x, y, 18));
      else burst(game, x, y, ['#ffc857', '#ffe7a3', '#ffffff'], 8, 1.2, 0, 14);
    },
    stomp: function (game, x, y) {
      if (G.gfx.has('stomp_star')) game.effects.push(new SpriteFx('stomp_star', x, y, 12));
      else burst(game, x, y, ['#ffffff', '#ffe7a3'], 6, 1.4, 0, 12);
    },
    dust: function (game, x, y) {
      if (G.gfx.has('dust_puff')) game.effects.push(new SpriteFx('dust_puff', x, y - 4, 15));
      else burst(game, x, y, ['#f7f4d5', '#b9e8d2'], 5, 0.8, -0.02, 14);
    },
    hurt: function (game, x, y) { burst(game, x, y, ['#d94f70', '#ffffff'], 8, 1.6, 0.05, 16); },
    popup: function (game, text, x, y) { game.effects.push(new Popup(text, x, y)); },
    coinPop: function (game, x, y) { game.effects.push(new CoinPop(game, x, y)); }
  };
})(window.G);
