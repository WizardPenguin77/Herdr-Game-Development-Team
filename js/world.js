/* world.js: level loader. Parses G.LEVEL_DATA rows + legend into a tile grid and an entity spawn list. */
window.G = window.G || {};
(function (G) {
  'use strict';

  // Known tile types. `color` is the placeholder used when there is no sprite named tile_<name> or <name>.
  // Add new solid tile names here when DESIGN.md introduces them.
  G.TILE_TYPES = {
    ground:      { solid: true, color: '#8a5a33', top: '#4cc94c' },
    dirt:        { solid: true, color: '#8a5a33' },
    brick:       { solid: true, color: '#c4512b' },
    block:       { solid: true, color: '#9aa0b0' },
    stone:       { solid: true, color: '#7d8597' },
    hard_block:  { solid: true, color: '#7d8597' },
    bonus_block: { solid: true, color: '#f2b632' },
    used_block:  { solid: true, color: '#8d6e4a' },
    pipe:        { solid: true, color: '#38b764' },
    // Hazard tile: not solid; damages the player in its top 8 px (G.CONFIG.hazards).
    spikes:      { solid: false, hazard: true, color: '#d94f70' }
  };

  // Canonical entity names (spawned, not part of the tile grid). See G.ENTITY_FACTORY in entities.js.
  var ENTITY_NAMES = {
    player_start: 1, coin: 1, goal: 1, checkpoint: 1, moving_platform: 1,
    moss_muncher: 1, breezebit: 1, prickle_pod: 1
  };
  // `pit` is an authoring marker only (DESIGN.md): empty air.
  var EMPTY_NAMES = { empty: 1, sky: 1, air: 1, none: 1, pit: 1 };

  // Tolerant name matching: alternative spellings map to one canonical name.
  var ALIASES = {
    enemy_walker: 'moss_muncher', walker: 'moss_muncher', muncher: 'moss_muncher', enemy_moss_muncher: 'moss_muncher',
    enemy_flyer: 'breezebit', flyer: 'breezebit', enemy_breezebit: 'breezebit', moth: 'breezebit',
    enemy_spiky: 'prickle_pod', spiky: 'prickle_pod', enemy_prickle_pod: 'prickle_pod', pod: 'prickle_pod',
    goal_flag: 'goal', beacon: 'goal', flag: 'goal', goal_beacon: 'goal',
    checkpoint_flag: 'checkpoint',
    platform: 'moving_platform', moving_platform_marker: 'moving_platform', platform_marker: 'moving_platform',
    spike: 'spikes', spike_hazard: 'spikes', spikes_hazard: 'spikes', spike_strip: 'spikes',
    question_block: 'bonus_block', bonus: 'bonus_block', unspent_bonus_block: 'bonus_block',
    spent_block: 'used_block', spent_bonus_block: 'used_block', used: 'used_block',
    breakable_brick: 'brick', bricks: 'brick',
    grass: 'ground', grass_ground: 'ground', grass_topped_ground: 'ground',
    start: 'player_start', spawn: 'player_start', player: 'player_start', player_spawn: 'player_start',
    pit_marker: 'pit', hazard_pit: 'pit', empty_air: 'empty'
  };
  // DESIGN.md legend chars, used only if the legend gives a name the engine doesn't recognize.
  var CHAR_DEFAULTS = {
    '#': 'ground', 'B': 'brick', '?': 'bonus_block', 'u': 'used_block', 'o': 'coin', 'P': 'player_start',
    'F': 'goal', 'C': 'checkpoint', 'e': 'moss_muncher', 'b': 'breezebit', 's': 'prickle_pod', 'S': 'spikes',
    'm': 'moving_platform', '^': 'pit'
  };

  function canonical(name) {
    var n = String(name).toLowerCase().trim().replace(/[\s-]+/g, '_');
    return ALIASES[n] || n;
  }
  function isKnown(n) { return !!(ENTITY_NAMES[n] || EMPTY_NAMES[n] || G.TILE_TYPES[n]); }

  G.World = function (data) {
    var T = G.TILE;
    data = data || {};
    var rows = Array.isArray(data.rows) ? data.rows.slice() : [];
    var legend = data.legend || {};
    if (rows.length === 0) {
      console.warn('G.LEVEL_DATA.rows missing or empty; using a flat placeholder level.');
      rows = [];
      for (var r = 0; r < 15; r++) rows.push(r >= 13 ? repeat('#', 40) : repeat('.', 40));
      legend = { '#': 'ground' };
    }
    if (rows.length !== 15) console.warn('Level has ' + rows.length + ' rows; expected 15.');

    var cols = 0, x, y;
    for (y = 0; y < rows.length; y++) cols = Math.max(cols, rows[y].length);
    for (y = 0; y < rows.length; y++) {
      if (rows[y].length !== cols) {
        console.warn('Level row ' + y + ' has length ' + rows[y].length + '; padding to ' + cols + '.');
        rows[y] = rows[y] + repeat('.', cols - rows[y].length);
      }
    }

    this.name = data.name || 'Untitled';
    this.theme = data.theme || {};
    this.cols = cols;
    this.rows = rows.length;
    this.pixelWidth = cols * T;
    this.pixelHeight = rows.length * T;
    this.tiles = [];     // tiles[ty][tx] = tile name string or null
    this.spawns = [];    // { type, tx, ty, x, y } (x, y = tile's top-left in pixels)
    this.playerStart = null;
    this.bumps = {};     // "tx,ty" -> frames left of the block-bounce animation

    for (y = 0; y < rows.length; y++) {
      var line = [];
      for (x = 0; x < cols; x++) {
        var ch = rows[y].charAt(x);
        var name = legend[ch];
        if (name === undefined) {
          if (ch !== '.' && ch !== ' ') G.util.warnOnce('legend:' + ch, 'Level char "' + ch + '" is not in the legend; treated as empty.');
          line.push(null);
          continue;
        }
        if (typeof name !== 'string') { line.push(null); continue; }
        name = canonical(name);
        if (!isKnown(name) && CHAR_DEFAULTS[ch]) {
          G.util.warnOnce('alias:' + name, 'Legend name "' + legend[ch] + '" not recognized; using DESIGN.md meaning of "' + ch + '" (' + CHAR_DEFAULTS[ch] + ').');
          name = CHAR_DEFAULTS[ch];
        }
        if (EMPTY_NAMES[name]) { line.push(null); continue; }
        if (ENTITY_NAMES[name]) {
          this.spawns.push({ type: name, tx: x, ty: y, x: x * T, y: y * T });
          if (name === 'player_start' && !this.playerStart) this.playerStart = { tx: x, ty: y };
          line.push(null);
          continue;
        }
        if (!G.TILE_TYPES[name]) {
          G.util.warnOnce('tile:' + name, 'Unknown legend value "' + name + '"; treated as a non-solid decoration.');
        }
        line.push(name);
      }
      this.tiles.push(line);
    }

    if (!this.playerStart) {
      console.warn('Level has no player_start; using column 2.');
      this.playerStart = { tx: 2, ty: Math.max(0, this.rows - 3) };
    }
  };

  G.World.canonicalName = canonical;

  G.World.prototype.tileAt = function (tx, ty) {
    if (ty < 0 || ty >= this.rows || tx < 0 || tx >= this.cols) return null;
    return this.tiles[ty][tx];
  };

  // Level sides are walls; above the top is open sky; below the bottom is a pit.
  G.World.prototype.isSolid = function (tx, ty) {
    if (tx < 0 || tx >= this.cols) return true;
    if (ty < 0 || ty >= this.rows) return false;
    var t = this.tiles[ty][tx];
    return !!(t && G.TILE_TYPES[t] && G.TILE_TYPES[t].solid);
  };

  G.World.prototype.setTile = function (tx, ty, name) {
    if (ty < 0 || ty >= this.rows || tx < 0 || tx >= this.cols) return;
    this.tiles[ty][tx] = name;
  };

  G.World.prototype.bump = function (tx, ty) { this.bumps[tx + ',' + ty] = 10; };
  G.World.prototype.updateBumps = function () {
    for (var k in this.bumps) if (--this.bumps[k] <= 0) delete this.bumps[k];
  };
  // Vertical draw offset (pixels) for a bouncing block.
  G.World.prototype.bumpOffset = function (tx, ty) {
    var t = this.bumps[tx + ',' + ty];
    return t ? -Math.round(Math.sin((t / 10) * Math.PI) * 4) : 0;
  };

  function repeat(s, n) { var o = ''; for (var i = 0; i < n; i++) o += s; return o; }
})(window.G);
