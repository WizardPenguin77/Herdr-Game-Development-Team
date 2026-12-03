/* M1 engine test yard (movement/collision/camera checks). Dev/test only. */
window.G = window.G || {};
G.TEST_ENGINE_LEVEL = {
  name: "Engine Test Yard",
  tileSize: 16,
  rows: [
    "                                                                ",
    "                                                                ",
    "                                                                ",
    "                                                                ",
    "                                                                ",
    "                                                                ",
    "                                                                ",
    "                                                                ",
    "                                                      BBBBB     ",
    "          BB?BB                                                 ",
    "                            ##   BBBBB      ##                  ",
    "                        #   ##            ####                  ",
    "   P                    #   ##          ######                  ",
    "##################   #############################  ############",
    "##################   #############################  ############"
  ],
  legend: {
    ' ': 'empty', '#': 'ground', 'B': 'brick', '?': 'bonus_block', 'u': 'used_block',
    'o': 'coin', 'P': 'player_start', 'F': 'goal', 'C': 'checkpoint',
    'e': 'moss_muncher', 'b': 'breezebit', 's': 'prickle_pod', 'S': 'spikes', 'm': 'moving_platform', '^': 'pit'
  },
  theme: { sky: ['#58b8d8', '#9be7e5', '#ffe7a3'] }
};
