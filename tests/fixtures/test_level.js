/* Programmer's gameplay test level (Milestones 3-4). Dev/test only: loaded by tests and by index.html?level=test.
   Layout (columns): P=2, coins 5-6, bonus block 9 (row 9) + brick 11, Moss Muncher pen 14-19 (walls 13, 20),
   spikes 26, Prickle Pod 30, Breezebit 36 (row 11), pit 42-44, checkpoint 50, moving platform col 56 (rows 8-12)
   over pit 55-59, pit 66-68, goal 90. */
window.G = window.G || {};
G.TEST_LEVEL_DATA = {
  name: "Gameplay Test Level",
  tileSize: 16,
  rows: [
    "                                                                                                ",
    "                                                                                                ",
    "                                                                                                ",
    "                                                                                                ",
    "                                                                                                ",
    "                                                                                                ",
    "                                                                                                ",
    "                                                                                                ",
    "                                                        m                                       ",
    "         ? B                                                                                    ",
    "                                                                                                ",
    "             #      #               b                                                           ",
    "  P  oo      #   e  #     S   s                   C     m                                 F     ",
    "########################################## ^ ##########     ######   ###########################",
    "##########################################   ##########     ######   ###########################"
  ],
  legend: {
    ' ': 'empty', '#': 'ground', 'B': 'brick', '?': 'bonus_block', 'u': 'used_block',
    'o': 'coin', 'P': 'player_start', 'F': 'goal', 'C': 'checkpoint',
    'e': 'moss_muncher', 'b': 'breezebit', 's': 'prickle_pod', 'S': 'spikes', 'm': 'moving_platform', '^': 'pit'
  },
  theme: { sky: ['#58b8d8', '#ffe7a3'] }
};
