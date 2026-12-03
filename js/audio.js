/* audio.js: WebAudio synthesized sound effects. Unlocked on the first key press (browser autoplay rules). */
window.G = window.G || {};
(function (G) {
  'use strict';

  // Each recipe: (ctx, out, t) -> schedules nodes starting at time t.
  function sweep(type, f0, f1, dur, vol) {
    return function (ctx, out, t) {
      var o = ctx.createOscillator(), g = ctx.createGain();
      o.type = type;
      o.frequency.setValueAtTime(f0, t);
      o.frequency.exponentialRampToValueAtTime(f1, t + dur);
      g.gain.setValueAtTime(vol, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g); g.connect(out);
      o.start(t); o.stop(t + dur + 0.02);
    };
  }

  // Plays notes [freq, start offset s, duration s] with one waveform.
  function notes(type, list, vol) {
    return function (ctx, out, t) {
      for (var i = 0; i < list.length; i++) {
        var o = ctx.createOscillator(), g = ctx.createGain(), n = list[i];
        o.type = type;
        o.frequency.setValueAtTime(n[0], t + n[1]);
        g.gain.setValueAtTime(0.0001, t);
        g.gain.setValueAtTime(vol, t + n[1]);
        g.gain.exponentialRampToValueAtTime(0.0001, t + n[1] + n[2]);
        o.connect(g); g.connect(out);
        o.start(t + n[1]); o.stop(t + n[1] + n[2] + 0.02);
      }
    };
  }

  var SFX = {
    jump: sweep('square', 280, 620, 0.12, 0.07),
    bump: sweep('square', 160, 90, 0.08, 0.08),
    coin: notes('square', [[988, 0, 0.06], [1319, 0.06, 0.14]], 0.06),
    pop: sweep('triangle', 440, 1100, 0.14, 0.12),
    stomp: sweep('square', 330, 70, 0.12, 0.09),
    hurt: sweep('sawtooth', 300, 90, 0.25, 0.08),
    pit: sweep('sine', 700, 60, 0.6, 0.12),
    checkpoint: notes('triangle', [[523, 0, 0.12], [659, 0.1, 0.12], [784, 0.2, 0.25]], 0.12),
    goal: notes('square', [[523, 0, 0.12], [659, 0.12, 0.12], [784, 0.24, 0.12], [1047, 0.36, 0.4]], 0.07)
  };

  G.audio = {
    ctx: null,
    master: null,
    muted: false,

    init: function () {
      if (this.ctx) {
        if (this.ctx.state === 'suspended') this.ctx.resume();
        return;
      }
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      try {
        this.ctx = new AC();
        this.master = this.ctx.createGain();
        this.master.gain.value = 0.8;
        this.master.connect(this.ctx.destination);
      } catch (e) {
        this.ctx = null;
      }
    },

    setMusic: function () { /* background music not implemented (cut for deadline) */ },

    play: function (name) {
      if (this.muted || !this.ctx || !SFX[name]) return;
      try { SFX[name](this.ctx, this.master, this.ctx.currentTime); } catch (e) { /* audio is optional */ }
    }
  };
})(window.G);
